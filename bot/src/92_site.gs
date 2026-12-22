// Site bağlantısı: bülten arşivi, siteden kayıt ve bir kerelik duyuru.
// Script Properties: SITE_URL (https://…) ve SITE_SECRET (en az 24 karakter; sitedeki RADAR_SECRET ile aynı).
// İkisi de yoksa bülten eskisi gibi çalışır; bu bölüm hiçbir şey yapmaz.

const SITE = {ARCHIVE_SHEET: 'Bültenler', SIGNUP_SHEET: 'Site Kayıtları', LEAVE_MARK: '%%LISTEDEN_CIK%%', CELL_LIMIT: 48000, SIGNUPS_PER_DAY: 100, SIGNUP_ALERTS: 5, SIGNUP_KEY: 'AI_FI_V5_SIGNUPS', NOTICE_KEY: 'AI_FI_V5_NOTICE'};
// Bir kez, gönderilen ilk bültenin başında görünür. Yeni duyuru için id ve metni değiştirin.
const NOTICE = {
  id: '2026-12-yenilendi', title: 'AI Ürün Radarı yenilendi',
  intro: 'Merhaba, yenilenen bültenin ilk sayısını okuyorsunuz. Neler değişti:',
  points: ['Artık 39 kaynağı tarıyoruz; rehberleri, söylentileri ve yatırım haberlerini eleyip gerçek ürün gelişmelerini seçiyoruz.',
    'Her haberde neyin değiştiğini ve neden önemli olduğunu yazıyoruz. Ürün henüz herkese açık değilse onu da belirtiyoruz.',
    'Aynı haber tekrar gelmesin diye gönderdiklerimizi 45 gün boyunca hatırlıyoruz.'],
  archivePoint: 'Bültenler artık sitemizde de yayımlanıyor. Kaçırdığınız günlere ', archiveLink: 'arşivden bakabilirsiniz',
  feedback: 'Gözünüze çarpan bir hata ya da eklenmesini istediğiniz bir özellik varsa dilediğiniz zaman bu maili yanıtlayıp bize yazabilirsiniz.',
  share: 'Bülteni beğeniyorsanız arkadaşlarınıza da önerin, ', shareLink: 'buradan ücretsiz kayıt olabilirler',
  sign: 'İyi okumalar dileriz.'
};

function siteUrl() { const v = String(props().getProperty('SITE_URL') || '').trim().replace(/\/+$/, ''); return /^https:\/\/[a-z0-9.-]+$/i.test(v) ? v : ''; }
function siteSecret() { const v = String(props().getProperty('SITE_SECRET') || '').trim(); return v.length >= 24 ? v : ''; }
/** Siteyle paylaşılan anahtarı bir kez oluşturur. Değeri günlüğe yazmaz. */
function setupSiteSecret() {
  if (!siteSecret()) props().setProperty('SITE_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  console.log('SITE_SECRET hazır. Değeri Proje Ayarları > Komut Dosyası Özellikleri bölümünden kopyalayın.');
}
function siteReady() { return !!(siteUrl() && siteSecret()); }
function signupUrl() { return siteUrl() || CONFIG.SIGNUP_FORM_URL; }
function pendingNotice() { return props().getProperty(SITE.NOTICE_KEY) === NOTICE.id ? null : NOTICE; }

// ---- Arşiv ----
/** Bültenin sitede gösterilen hali. Abone bilgisi içermez. */
function issueData(report, items, diagnostics) {
  const d = diagnostics || {}, s = LAST_FETCH_STATS || {ok: 0, total: 0};
  return {date: localDate(), subject: report.subject, summary: report.summary, trends: report.trends, tip: report.tip, minutes: readingMinutes(report, items),
    counts: {sources: s.total, sourcesOk: s.ok, candidates: d.aday || 0, productNews: d.urunHaberi || 0, events: d.olay || 0, published: items.length},
    items: items.map(function(n) {
      return {company: n.facts.company, product: n.facts.product, topic: n.facts.topic, access: n.facts.access, title: n.text.title, summary: n.text.summary, why: n.text.why,
        link: n.link, source: sourceLabel(n), score: n.score, brief: !!n.brief};
    })};
}
function issueHeader(x) { return {date: x.date, subject: x.subject, summary: x.summary, count: x.items.length, companies: Array.from(new Set(x.items.map(function(i) { return i.company; }))).slice(0, 6)}; }
/** Bülteni arşive yazar (aynı gün varsa günceller) ve siteye haber verir. Hata gönderimi durdurmaz. Dönüş: arşivlendi mi? */
function archiveIssue(issue) {
  if (!siteReady()) return false;
  if (!writeArchive(issue) && !writeArchive(issue)) return false;  // geçici tablo hatasında bir kez daha dener
  pingSite(issue.date);
  return true;
}
function writeArchive(issue) {
  try {
    const x = Object.assign({}, issue, {items: issue.items.slice()});
    while (JSON.stringify(x).length > SITE.CELL_LIMIT && x.items.length > 1) x.items.pop();
    const book = subscriberBook(), sheet = book.getSheetByName(SITE.ARCHIVE_SHEET) || book.insertSheet(SITE.ARCHIVE_SHEET);
    const row = ['Bülten ' + x.date, JSON.stringify(issueHeader(x)), JSON.stringify(x)], rows = sheet.getDataRange().getValues();
    const at = rows.findIndex(function(r) { return r[0] === row[0]; });
    if (at >= 0) sheet.getRange(at + 1, 1, 1, 3).setValues([row]); else sheet.appendRow(row);
    SpreadsheetApp.flush();
    return true;
  } catch (e) { Logger.log('Arşive yazılamadı: ' + e.message); return false; }
}
/** Site önbelleğini hemen yeniler. Ulaşılamazsa site en geç bir saat içinde kendisi yeniler. */
function pingSite(date) {
  try {
    const r = UrlFetchApp.fetch(siteUrl() + '/api/yenile', {method: 'post', contentType: 'application/json', headers: {Authorization: 'Bearer ' + siteSecret()},
      payload: JSON.stringify({date: date}), muteHttpExceptions: true, followRedirects: false, timeoutSeconds: 10});
    if (r.getResponseCode() !== 200) Logger.log('Site yenilenemedi: HTTP ' + r.getResponseCode());
  } catch (e) { Logger.log('Siteye haber verilemedi: ' + e.message); }
}
function archiveRows() {
  const sheet = subscriberBook().getSheetByName(SITE.ARCHIVE_SHEET);
  return sheet ? sheet.getDataRange().getValues().filter(function(r) { return /^Bülten \d{4}-\d\d-\d\d$/.test(r[0]); }) : [];
}

/** Bozuk satır (elle değiştirilmiş hücre) null olur; diğer bültenleri etkilemez. */
function archived(r) { try { const x = {header: JSON.parse(r[1]), issue: JSON.parse(r[2])}; return x.header && x.issue && x.header.date && Array.isArray(x.issue.items) ? x : null; } catch (e) { return null; } }

// ---- Web uygulaması (yalnız sitenin sunucusu çağırır) ----
function doPost(e) {
  let out;
  try {
    const d = JSON.parse(e.postData.contents), secret = siteSecret();
    if (!secret || hash(String(d.secret || '')) !== hash(secret)) out = {ok: false, error: 'unauthorized'};
    else if (d.action === 'list') out = {ok: true, issues: archiveRows().map(archived).filter(Boolean).map(function(x) { return x.header; }).sort(function(a, b) { return a.date < b.date ? 1 : -1; })};
    else if (d.action === 'issue') { const r = archiveRows().find(function(x) { return x[0] === 'Bülten ' + d.date; }); const x = r && archived(r); out = {ok: true, issue: x ? x.issue : null}; }
    else if (d.action === 'signup') out = registerSignup(d);
    else if (d.action === 'leave') out = leaveList(d.token);
    else out = {ok: false, error: 'unknown_action'};
  } catch (err) { Logger.log('Site isteği: ' + err.message); out = {ok: false, error: 'server_error'}; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
/** Tabloya yazılacak metin: "=" ile başlayan girdi formül olarak çalışmasın. */
function sheetText(s, max) { const v = String(s || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max); return /^[=+\-@']/.test(v) ? "'" + v : v; }
/** Siteden gelen kayıtların sekmesi. Google Form'un yazdığı sekmeden ayrıdır: iki taraf birbirinin satırına dokunmaz. */
function signupSheet(create) {
  const book = subscriberBook(), found = book.getSheetByName(SITE.SIGNUP_SHEET);
  if (found || !create) return found;
  const sheet = book.insertSheet(SITE.SIGNUP_SHEET);
  sheet.appendRow(['Zaman damgası', 'E-posta', 'Ad', 'İlgi alanları', 'Nereden', 'Not', 'AKTİF Mİ?']);
  return sheet;
}
/** Siteden gelen kaydı onay bekleyen satır olarak ekler. */
function registerSignup(d) {
  const email = String(d.email || '').trim().toLowerCase();
  if (!isEmail(email) || email.length > 200 || /^[=+\-@']/.test(email)) return {ok: false, error: 'invalid_fields'};
  // Bülten çalışması script kilidini kullanır; kayıt onu beklemesin ve engellemesin diye ayrı kilit.
  const lock = LockService.getUserLock();
  if (!lock.tryLock(8000)) return {ok: false, error: 'busy'};
  try {
    // Sınır önce: dolduğunda abone olan ve olmayan adres aynı yanıtı alır, liste dışarıdan yoklanamaz.
    const saved = String(props().getProperty(SITE.SIGNUP_KEY) || '').split('|'), used = saved[0] === localDate() ? Number(saved[1]) || 0 : 0;
    if (used >= SITE.SIGNUPS_PER_DAY) return {ok: false, error: 'busy'};
    const rows = subscriberRows();
    const state = function(r) { return String(r[6] || '').trim().toUpperCase(); };
    // Aktif ya da onay bekleyen adres yeniden eklenmez. Listeden çıkmış kişi yeniden başvurabilir; notunda belirtilir.
    const same = rows.slice(1).filter(function(r) { return String(r[1] || '').trim().toLowerCase() === email; });
    if (same.some(function(r) { return state(r) === 'EVET' || state(r) === ''; })) return {ok: true, status: 'exists'};
    const note = (same.length ? '[Daha önce listeden çıkmıştı] ' : '') + String(d.note || '');
    const interests = (Array.isArray(d.interests) ? d.interests : []).slice(0, 8).map(function(x) { return String(x).slice(0, 60); }).join(', ');
    signupSheet(true).appendRow([new Date(), email, sheetText(d.name, 80), sheetText(interests, 300), 'Web sitesi', sheetText(note, 1000), '']);
    SpreadsheetApp.flush();
    props().setProperty(SITE.SIGNUP_KEY, localDate() + '|' + (used + 1));
    // Kayıt yazıldı: bildirimdeki hata kaydı başarısız göstermesin.
    try {
      if (used < SITE.SIGNUP_ALERTS && MailApp.getRemainingDailyQuota() > recipientsFromRows(rows).length + 5) notifySignup(rows.slice(1).filter(function(r) { return r[1] && state(r) === ''; }).length + 1);
    } catch (e) { Logger.log('Kayıt bildirimi hazırlanamadı: ' + e.message); }
    return {ok: true, status: 'pending'};
  } finally { lock.releaseLock(); }
}
function notifySignup(waiting) {
  try {
    const to = ownerEmail();
    if (to) MailApp.sendEmail({to: to, name: CONFIG.EMAIL_NAME, subject: 'AI Ürün Radarı: siteden yeni kayıt', body: 'Onay bekleyen kayıt sayısı: ' + waiting + '.\nBülteni almaları için "' + SITE.SIGNUP_SHEET + '" sekmesinde G sütununa EVET yazın.'});
  } catch (e) { Logger.log('Kayıt bildirimi gönderilemedi: ' + e.message); }
}

// ---- Tek tıkla listeden çıkma ----
/** Adrese özel, tahmin edilemez kod. Adres bağlantıda görünmez. */
function leaveToken(email, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('listeden-cik:' + email, secret || siteSecret(), Utilities.Charset.UTF_8)).replace(/=+$/, '');
}
/** Ortak bültendeki işareti kişiye özel bağlantıyla değiştirir. */
function personalize(message, to) {
  if (message.htmlBody.indexOf(SITE.LEAVE_MARK) < 0) return message;
  const url = siteReady() ? siteUrl() + '/cik?k=' + leaveToken(to) : 'mailto:' + contactEmail() + '?subject=' + encodeURIComponent('AI Ürün Radarı: listeden çıkar');
  return Object.assign({}, message, {htmlBody: message.htmlBody.split(SITE.LEAVE_MARK).join(url), body: message.body.split(SITE.LEAVE_MARK).join(url)});
}
/** Kodun sahibini iki sekmede de HAYIR yapar. */
function leaveList(token) {
  if (!/^[\w-]{43}$/.test(String(token || ''))) return {ok: false, error: 'invalid_token'};
  const secret = siteSecret();  // satır başına bir özellik okuması yapılmasın
  // Uydurma kodlar kilidi tutmasın: önce kilitsiz aranır.
  if (!subscriberRows().slice(1).some(function(r) { const m = String(r[1] || '').trim().toLowerCase(); return isEmail(m) && leaveToken(m, secret) === token; })) return {ok: false, error: 'invalid_token'};
  const lock = LockService.getUserLock();
  if (!lock.tryLock(8000)) return {ok: false, error: 'busy'};
  try {
    let known = false;
    [subscriberBook().getSheetByName(CONFIG.MAIL_LIST_SHEET_NAME), signupSheet(false)].forEach(function(sheet) {
      if (sheet) sheet.getDataRange().getValues().forEach(function(r, i) {
        const email = String(r[1] || '').trim().toLowerCase();
        if (!i || !isEmail(email) || leaveToken(email, secret) !== token) return;
        known = true;
        if (String(r[6] || '').trim().toUpperCase() !== 'HAYIR') sheet.getRange(i + 1, 7, 1, 1).setValues([['HAYIR']]);
      });
    });
    SpreadsheetApp.flush();
    return known ? {ok: true} : {ok: false, error: 'invalid_token'};
  } finally { lock.releaseLock(); }
}
