// İşletim: ayarlar, süre bütçesi, kilit, tetikleyiciler, hata uyarısı, kaynak sağlığı, kontrol ve test işlevleri.

function props() { return PropertiesService.getScriptProperties(); }
function assertTime(reserveMs) {
  if (RUN_DEADLINE && Date.now() + (reserveMs || 0) >= RUN_DEADLINE) throw new Error('Çalışma süresi doldu; kısa süre sonra yeniden denenecek.');
}
function localDate(d) { return Utilities.formatDate(d || new Date(), CONFIG.TIME_ZONE, 'yyyy-MM-dd'); }
function localDay(d) { return new Date(localDate(d) + 'T12:00:00Z').getUTCDay(); }
function withRunLock(action) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) { Logger.log('Başka bir çalışma sürüyor; atlandı.'); return {status: 'locked'}; }
  RUN_DEADLINE = Date.now() + CONFIG.MAX_RUN_MS; RUN_USAGE = {};
  try { return action(); } finally { RUN_DEADLINE = 0; lock.releaseLock(); }
}
function emailProperty(name) { const v = String(props().getProperty(name) || '').trim().toLowerCase(); return isEmail(v) ? v : ''; }
/** Abone tablosu. Kimliği kodda değil, Script Properties'te durur. */
function subscriberBook() {
  const id = String(props().getProperty('MAIL_LIST_SHEET_ID') || '').trim();
  if (!id) throw new Error('Script Properties içinde MAIL_LIST_SHEET_ID eksik (abone tablosunun kimliği).');
  return SpreadsheetApp.openById(id);
}
function contactEmail() { return emailProperty('CONTACT_EMAIL'); }
function ownerEmail() {
  const v = emailProperty('OWNER_EMAIL') || contactEmail();
  if (v) return v;
  try { return Session.getEffectiveUser().getEmail(); } catch (e) { return ''; }
}
/** Sistem sahibine uyarı. Aynı konu günde bir kez gider; uyarı hatası ana akışı bozmaz. */
function notifyOwner(subject, body) {
  try {
    const to = ownerEmail(), stamp = localDate() + '|' + subject;
    if (!to || props().getProperty(CONFIG.ALERT_KEY) === stamp) return false;
    MailApp.sendEmail({to: to, subject: '⚠️ AI Ürün Radarı: ' + subject, name: CONFIG.EMAIL_NAME,
      body: body + '\n\nAyrıntı: script.google.com → proje → Yürütmeler (Executions).\nSürüm ' + CONFIG.VERSION + ', ' + Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy-MM-dd HH:mm')});
    props().setProperty(CONFIG.ALERT_KEY, stamp);
    return true;
  } catch (e) { Logger.log('Uyarı maili gönderilemedi: ' + e.message); return false; }
}
/** Bir kaynak art arda N gün alınamazsa sahibine bir kez haber verir (sessizce ölen kaynaklar için). */
function trackFeedHealth(stats) {
  let saved = {};
  try { saved = JSON.parse(props().getProperty(CONFIG.FEED_HEALTH_KEY) || '{}'); } catch (e) { saved = {}; }
  if (saved.date === localDate()) return;  // aynı günkü yeniden denemeler gün sayılmaz
  const health = saved.days || {}, next = {}, dead = [];
  stats.failed.forEach(function(name) { next[name] = (health[name] || 0) + 1; if (next[name] === CONFIG.FEED_ALERT_AFTER) dead.push(name); });
  props().setProperty(CONFIG.FEED_HEALTH_KEY, JSON.stringify({date: localDate(), days: next}));
  const told = !dead.length || notifyOwner('Kaynak yanıt vermiyor', CONFIG.FEED_ALERT_AFTER + ' gündür alınamayan kaynak: ' + dead.join(', ') + '. Adres değişmiş olabilir; 10_sources bölümünü kontrol edin.');
  // Uyarı gidemediyse (kota, aynı gün başka uyarı) sayaç bir geri alınır ve yarın yeniden denenir.
  if (!told) { dead.forEach(function(name) { next[name]--; }); props().setProperty(CONFIG.FEED_HEALTH_KEY, JSON.stringify({date: localDate(), days: next})); }
}

// ---- Tetikleyiciler ----
function installDailyTrigger() {
  const old = ScriptApp.getProjectTriggers().filter(function(t) { return t.getHandlerFunction() === 'runDailyIntelligence'; });
  ScriptApp.newTrigger('runDailyIntelligence').timeBased().atHour(CONFIG.SEND_HOUR).everyDays(1).inTimezone(CONFIG.TIME_ZONE).create();
  old.forEach(function(t) { ScriptApp.deleteTrigger(t); });
  Logger.log('Günlük tetikleyici kuruldu: ' + CONFIG.SEND_HOUR + ':00-' + (CONFIG.SEND_HOUR + 1) + ':00 (' + CONFIG.TIME_ZONE + '). Hafta sonu gönderim yok.');
}
function deleteTriggers(handler) {
  ScriptApp.getProjectTriggers().filter(function(t) { return t.getHandlerFunction() === handler; }).forEach(function(t) { ScriptApp.deleteTrigger(t); });
}
function deleteDailyTrigger() { deleteTriggers('runDailyIntelligence'); deleteTriggers('retryDailyIntelligence'); }
/** Geçici arızada 20 dk sonra yeniden dener (günde en çok 2). Dönüş: yeniden deneme kuruldu mu? */
function scheduleRetry() {
  const today = localDate(), raw = String(props().getProperty(CONFIG.RETRY_KEY) || '').split('|');
  const used = raw[0] === today ? Number(raw[1]) || 0 : 0;
  if (used >= CONFIG.RETRY_LIMIT) return false;
  try {
    deleteTriggers('retryDailyIntelligence');
    ScriptApp.newTrigger('retryDailyIntelligence').timeBased().after(CONFIG.RETRY_MINUTES * 60000).create();
    props().setProperty(CONFIG.RETRY_KEY, today + '|' + (used + 1));
    return true;
  } catch (e) { Logger.log('Yeniden deneme kurulamadı: ' + e.message); return false; }
}
function retryDailyIntelligence() { return runDailyIntelligence(); }

// ---- Kurulum, kontrol, test ----
/** Hiçbir mail göndermeden ve hiçbir şey yazmadan ayarları denetler. */
function checkSystem() {
  const p = props(), result = {version: CONFIG.VERSION, checks: {}}, set = function(k, fn) { try { result.checks[k] = fn(); } catch (e) { result.checks[k] = 'HATA: ' + e.message; } };
  set('OPENAI_KEY', function() { return p.getProperty('OPENAI_KEY') ? 'var' : 'EKSİK (zorunlu)'; });
  set('MAIL_LIST_SHEET_ID', function() { subscriberBook(); return 'var'; });
  set('CONTACT_EMAIL', function() { return contactEmail() ? 'var' : 'eksik (mailde iletişim adresi görünmez)'; });
  set('TEST_EMAIL', function() { return emailProperty('TEST_EMAIL') ? 'var' : 'eksik (test maili gönderilemez)'; });
  set('uyariAdresi', function() { return ownerEmail() ? 'var' : 'eksik'; });
  set('aktifAlici', function() { return getMailListFromSheet().length; });
  set('kalanMailKotasi', function() { return MailApp.getRemainingDailyQuota(); });
  set('gunlukTetikleyici', function() { return ScriptApp.getProjectTriggers().filter(function(t) { return t.getHandlerFunction() === 'runDailyIntelligence'; }).length; });
  set('bekleyenGonderim', function() { const x = loadPending(); return x ? (x.corrupt ? 'bozuk' : x.data.date) : 'yok'; });
  set('sonGonderim', function() { return p.getProperty(CONFIG.LAST_DATE_KEY) || 'yok'; });
  set('onayBekleyenKayit', function() { return subscriberRows().slice(1).filter(function(r) { return isEmail(String(r[1] || '').trim()) && !String(r[6] || '').trim(); }).length; });
  set('site', function() { return siteReady() ? siteUrl() + ', arşivde ' + archiveRows().length + ' bülten' : 'bağlı değil (SITE_URL ve SITE_SECRET)'; });
  set('duyuru', function() { return pendingNotice() ? 'ilk bültende gösterilecek' : 'gösterildi'; });
  set('olayDefteri', function() { return loadLedger().length + ' kayıt'; });
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}
function testRecipient() {
  const to = emailProperty('TEST_EMAIL');
  if (!to) throw new Error('Önce Script Properties içine geçerli bir TEST_EMAIL ekleyin.');
  return to;
}
/** Örnek içerikle tasarım testi. Yalnız TEST_EMAIL'e gider; ağ ve model kullanmaz. */
function sendTestEmailWithFakeData() {
  return withRunLock(function() {
    const to = testRecipient(), m = previewEmailWithFakeData();
    m.subject = '[TEST, ÖRNEK] ' + m.subject;
    MailApp.sendEmail(Object.assign({to: to}, m));
    return {status: 'test_sent'};
  });
}
/** Bugünün gerçek bülteni, yalnız TEST_EMAIL'e. Bellek, defter ve abonelere dokunmaz. */
function sendTestEmailWithLiveData() {
  return withRunLock(function() {
    const to = testRecipient(), r = prepareDailyReport(), m = renderEmail(r.report, r.items);
    m.subject = '[TEST] ' + m.subject;
    MailApp.sendEmail(Object.assign({to: to}, m));
    return {status: 'test_sent', diagnostics: r.diagnostics};
  });
}
/** Mail göndermeden günün bültenini üretir; sonuç günlükte görünür. */
function testRunNow() {
  return withRunLock(function() {
    const r = prepareDailyReport(), m = renderEmail(r.report, r.items);
    Logger.log(m.subject + '\n\n' + m.body);
    return {diagnostics: r.diagnostics, message: m};
  });
}
function clearMemory() {
  return withRunLock(function() {
    if (props().getProperty(CONFIG.PENDING_KEY)) throw new Error('Önce bekleyen gönderimi tamamlayın.');
    const p = props();
    [CONFIG.LEGACY_CACHE_KEY].concat(seenKeys()).forEach(function(k) { p.deleteProperty(k); });
    Object.keys(p.getProperties()).filter(function(k) { return k.indexOf(CONFIG.LEDGER_KEY) === 0; }).forEach(function(k) { p.deleteProperty(k); });
  });
}
function previewEmailWithFakeData() {
  const mk = function(company, product, topic, access, score, title, summary, why) {
    return {title: title, link: 'https://example.com/ornek', source: 'Örnek Kaynak', sourceType: 'official', summary: '', related: [], score: score,
      facts: {company: company, product: product, topic: topic, access: access}, text: {title: title, summary: summary, why: why}};
  };
  return renderEmail({subject: 'Örnek bülten, haberler gerçek değil', summary: 'Bu bir tasarım testidir; aşağıdaki haberlerin hiçbiri gerçek değildir.',
    trends: ['Örnek eğilim: Örnek AI ve Demo Yazılım aynı hafta içinde sesli kontrol ekledi.'], tip: 'Örnek öneri: kısa bir belgeyi yükleyip özeti kaynağıyla karşılaştırın.'}, [
    mk('Örnek AI', 'Demo Model 2', 'model', 'ga', 84, 'Örnek AI, Demo Model 2\'yi geliştiricilere açtı', 'Model uzun belgeleri tek seferde okuyabiliyor ve API üzerinden kullanılıyor.', 'Uzun sözleşmeleri parçalara bölmeden özetlemek mümkün oluyor.'),
    mk('Demo Yazılım', 'Demo Kod', 'developer', 'preview', 63, 'Demo Kod, testleri arka planda çalıştırmaya başladı', 'Özellik önizleme aşamasında; komut satırından açılıyor.', 'Uzun test adımlarında beklemek gerekmiyor.'),
    mk('Test Ses', 'Test Ses 1', 'app', 'waitlist', 52, 'Test Ses, toplantı notlarını Türkçe çıkarıyor', 'Erişim bekleme listesiyle veriliyor.', '')]);
}
