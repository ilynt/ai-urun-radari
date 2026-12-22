// Teslimat: alıcı listesi, kota ve kesintiye dayanıklı gönderim (aynı bülten aynı kişiye iki kez gitmez).

function getMailListFromSheet() { return recipientsFromRows(subscriberRows()); }
/** Google Form yanıtları ile siteden gelen kayıtlar; ilk satır başlıktır. */
function subscriberRows() {
  const sheet = subscriberBook().getSheetByName(CONFIG.MAIL_LIST_SHEET_NAME), extra = signupSheet(false);
  if (!sheet) throw new Error('Sekme bulunamadı: ' + CONFIG.MAIL_LIST_SHEET_NAME);
  return sheet.getDataRange().getValues().concat(extra ? extra.getDataRange().getValues().slice(1) : []);
}
/** G sütunu: boş bırakılan kayıt da aktiftir; HAYIR ya da başka bir şey yazan almaz. */
function isActive(r) { return /^(|EVET|AKT[İI]F|TRUE)$/.test(String(r[6] == null ? '' : r[6]).trim().toUpperCase()); }
/** Sütunlar: A zaman, B e-posta, …, G "Aktif". Aynı adres kaç satırda geçerse geçsin bir kez alınır. */
function recipientsFromRows(rows) {
  const seen = Object.create(null), result = [];
  rows.slice(1).forEach(function(r) {
    const email = String(r[1] || '').trim().toLowerCase();
    if (!isActive(r) || seen[email] || !isEmail(email)) return;
    seen[email] = true; result.push(email);
  });
  if (result.length > CONFIG.MAX_RECIPIENTS) throw new Error('Alıcı sayısı güvenli sınırı aşıyor.');
  return result;
}
function isEmail(s) { return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(s || '')); }
/** Bugün kaç kişiye gönderilebilir? Kota yetmiyorsa bir mail sahibine uyarı için ayrılır; hiç yer yoksa hata verir. */
function checkQuota(count) {
  const quota = MailApp.getRemainingDailyQuota(), sendable = quota >= count ? count : quota - 1;
  if (count && sendable < 1) throw new Error('E-posta kotası yetersiz. Gereken: ' + count + ', kalan: ' + quota);
  return sendable;
}

function savePending(data) {
  const json = JSON.stringify(data);
  if (Utilities.newBlob(json).getBytes().length > CONFIG.MAX_PENDING_BYTES) throw new Error('Bekleyen bülten kayıt sınırını aşıyor.');
  clearPending();  // önceki yarım yazımın artıkları birikmesin
  props().setProperty(CONFIG.PENDING_KEY, JSON.stringify(Object.assign({date: data.date}, writeChunks('AI_FI_V4_DATA_', json))));
}
/** Bekleyen gönderim: null (yok), {manifest, data} veya {corrupt: true, date}. Geçici okuma hatası yukarı fırlatılır; sağlam kayıt bozuk sanılıp silinmez. */
function loadPending() {
  const raw = props().getProperty(CONFIG.PENDING_KEY);
  if (!raw) return null;
  const all = props().getProperties(); let m = null;
  try { m = JSON.parse(raw); return {manifest: m, data: JSON.parse(readChunks(m, all))}; }
  catch (e) { Logger.log('Bekleyen gönderim okunamadı: ' + e.message); return {corrupt: true, date: (m && m.date) || ''}; }
}
function deliveryKey(id, recipient) { return 'AI_FI_V4_SENT_' + id + '_' + hash(recipient); }
function deliverPending(active) {
  const pending = loadPending(), m = pending.manifest, data = pending.data, allowed = Object.create(null), done = props().getProperties();
  data.recipients.forEach(function(h) { allowed[h] = true; });
  const waiting = active.filter(function(to) { return allowed[hash(to)] && !done[deliveryKey(m.id, to)]; });
  // Abone sayısı günlük sınırı aşarsa bülten herkes için iptal olmaz: sığan kadarına gider, sahibine haber verilir.
  const remaining = waiting.slice(0, checkQuota(waiting.length)), over = waiting.length - remaining.length;
  let sent = 0, streak = 0; const failed = [];
  remaining.forEach(function(to) {
    assertTime(8000);
    try { MailApp.sendEmail(Object.assign({to: to}, personalize(data.message, to))); }
    catch (e) {
      // Tek hatalı adres diğer aboneleri engellemez; hizmet genelindeki arızada durulur ve yeniden denenir.
      failed.push(e.message);
      if (++streak >= 3) throw new Error('Mail servisi yanıt vermiyor: ' + e.message);
      return;
    }
    props().setProperty(deliveryKey(m.id, to), '1'); sent++; streak = 0;
  });
  if (remaining.length && !sent) throw new Error('Hiçbir alıcıya gönderilemedi: ' + failed[0]);
  // Hiç kimseye gitmemiş bülten "gönderildi" sayılmaz.
  if (!sent && !pendingWasSent(m)) { clearPending(); return {status: 'no_recipients', sent: 0, failed: 0, date: data.date}; }
  finishPending(data);
  if (over) notifyOwner('Günlük mail sınırı aşıldı', over + ' aboneye bugünkü bülten gidemedi. Ücretsiz Gmail hesabı günde 100 alıcıya gönderebilir; Google Workspace hesabı ya da ayrı bir mail servisi gerekir.');
  else if (active.length >= CONFIG.RECIPIENT_WARN && localDay() === 1) notifyOwner('Abone sınırına yaklaşıldı', active.length + ' aktif abone var; ücretsiz Gmail hesabının günlük sınırı 100 alıcı.');
  if (failed.length) notifyOwner('Bazı alıcılara gönderilemedi', failed.length + ' adrese gönderim başarısız oldu. İlk hata: ' + failed[0]);
  Logger.log('Bülten tamamlandı; bu çalışmada gönderilen: ' + sent);
  return {status: 'sent', sent: sent, failed: failed.length, over: over, date: data.date};
}
function finishPending(data) {
  // Bekleyen kayıt en son silinir: arada kesilirse yeniden deneme kimseye ikinci mail göndermeden buradan sürer.
  const lost = [];
  try { rememberSeenHashes(data.hashes); } catch (e) { lost.push('görülen haberler: ' + e.message); }
  try { if (data.ledger && data.ledger.length) appendLedger(data.ledger); } catch (e) { lost.push('Olay Defteri: ' + e.message); }
  if (data.notice) props().setProperty(SITE.NOTICE_KEY, data.notice);
  props().setProperty(CONFIG.LAST_DATE_KEY, data.date);
  clearPending();
  if (lost.length) { Logger.log('Bellek yazılamadı: ' + lost.join('; ')); notifyOwner('Bellek yazılamadı', 'Bülten gitti ama gönderilen haberler kaydedilemedi; yarın bazı haberler tekrar edebilir. ' + lost.join('; ')); }
}
function clearPending() {
  // Önce ana kayıt silinir: temizlik yarıda kesilirse kalan parçalar yeni bir gönderim başlatamaz, sonraki temizlikte silinir.
  props().deleteProperty(CONFIG.PENDING_KEY);
  Object.keys(props().getProperties()).filter(function(k) { return /^AI_FI_V4_(DATA|SENT)_/.test(k); }).forEach(function(k) { props().deleteProperty(k); });
}
/** Bu bekleyen bültenden en az bir kişiye gönderildi mi? */
function pendingWasSent(m) {
  return Object.keys(props().getProperties()).some(function(k) { return k.indexOf('AI_FI_V4_SENT_' + m.id + '_') === 0; });
}
