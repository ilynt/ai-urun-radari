// Site bağlantısı: arşiv, siteden kayıt, duyuru ve günlük mail sınırı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, news, plain, backend, launchFeeds, rows, SHEET } from './_helpers.mjs';
const SECRET = 'x'.repeat(32), SITE = { SITE_URL: 'https://radar.example.com/', SITE_SECRET: SECRET }, LIST = 'Form Yanıtları 1', EXTRA = 'Site Kayıtları';
const run = (o = {}, b = {}) => { const h = backend({ feeds: launchFeeds, ...b }), sheets = { [SHEET]: { [LIST]: rows(o.to || ['a@example.com', 'b@example.com']) } };
  const g = load({ fetch: (r) => (r.url.startsWith('https://radar.example.com/') ? (o.site ? o.site(r) : { body: '{}' }) : h(r)), sheets, ...o, properties: { ...SITE, ...(o.properties || {}) } }); g.book = (o.sheets || sheets)[SHEET]; return g; };
const call = (g, d) => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify({ secret: SECRET, ...d }) } }).getContent());
const signup = (g, d = {}) => call(g, { action: 'signup', email: 'yeni@example.com', name: 'Yeni Okur', ...d });

// ---- Arşiv ----
test('Gönderilen bülten arşive yazılır, siteye haber verilir, mailde web bağlantısı olur', () => {
  const g = run(); assert.equal(g.ctx.runDailyIntelligence().status, 'sent');
  const l = call(g, { action: 'list' }); assert.equal(l.issues.length, 1); assert.equal(l.issues[0].date, '2026-12-21'); assert.equal(l.issues[0].count, 1);
  const x = call(g, { action: 'issue', date: '2026-12-21' }).issue; assert.match(x.items[0].title, /Alpha 1/); assert.equal(x.counts.published, 1); assert.ok(x.counts.candidates >= 2);
  const ping = g.fetches.find((f) => f.url === 'https://radar.example.com/api/yenile'); assert.equal(ping.headers.Authorization, 'Bearer ' + SECRET);
  assert.match(g.mail[0].htmlBody, /radar\.example\.com\/bulten\/2026-12-21/); assert.match(g.mail[0].body, /Sitede oku: https:\/\/radar\.example\.com\/bulten\/2026-12-21/);
});
test('Arşivde abone adresi bulunmaz', () => { const g = run(); g.ctx.runDailyIntelligence(); assert.doesNotMatch(JSON.stringify(g.book['Bültenler']), /[ab]@example|iletisim@/); });
test('Site ya da tablo arızası gönderimi durdurmaz', () => {
  const g = run({ site: () => new Error('site kapalı') }); assert.equal(g.ctx.runDailyIntelligence().sent, 2);
  const k = run(); k.eval('archiveRows = null; const __o = SpreadsheetApp.openById; SpreadsheetApp.openById = function(id) { const b = __o(id); b.insertSheet = function() { throw new Error("yetki yok"); }; return b; }');
  assert.equal(k.ctx.runDailyIntelligence().sent, 2); assert.doesNotMatch(k.mail[0].htmlBody, /Sitede oku/);
});
test('Aynı gün yeniden arşivleme ikinci satır açmaz', () => {
  const g = run(), i = (s) => g.ctx.issueData({ subject: s, summary: 'Özet', trends: [], tip: '' }, [news()], {});
  g.ctx.archiveIssue(i('İlk')); g.ctx.archiveIssue(i('İkinci')); assert.equal(g.book['Bültenler'].length, 1); assert.equal(call(g, { action: 'list' }).issues[0].subject, 'İkinci');
});
test('Çok uzun bülten hücre sınırına sığdırılır', () => {
  const g = run(), many = Array.from({ length: 12 }, () => news({ text: { title: 'T', summary: 'uzun '.repeat(1500), why: '' } }));
  assert.equal(g.ctx.archiveIssue(g.ctx.issueData({ subject: 's', summary: 'ö', trends: [], tip: '' }, many, {})), true); assert.ok(g.book['Bültenler'][0][2].length <= 48000);
});
test('Site ayarı yoksa bülten eskisi gibi çalışır', () => {
  for (const p of [{ SITE_URL: '' }, { SITE_SECRET: 'kısa' }, { SITE_URL: 'javascript:alert(1)' }]) { const g = run({ properties: p }); assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.equal(g.book['Bültenler'], undefined); assert.doesNotMatch(g.mail[0].htmlBody, /Sitede oku/); }
  assert.match(run({ properties: { SITE_URL: '' } }).ctx.previewEmailWithFakeData().htmlBody, /forms\.gle/);
});

// ---- Web uygulaması ----
test('Anahtarsız veya bozuk istek reddedilir', () => {
  const g = run(); assert.equal(call(g, { secret: 'yanlış', action: 'list' }).error, 'unauthorized'); assert.equal(call(g, { action: 'sil' }).error, 'unknown_action');
  assert.equal(JSON.parse(g.ctx.doPost({ postData: { contents: '{bozuk' } }).getContent()).ok, false);
  assert.equal(call(run({ properties: { SITE_SECRET: '' } }), { secret: '', action: 'list' }).error, 'unauthorized');
});
test('Siteden kayıt EVET olarak eklenir, sıradaki bülteni alır ve kimseye kayıt maili gitmez', () => {
  const g = run(); assert.deepEqual(signup(g, { email: ' Yeni@Example.com ', interests: ['Tasarım', 'Öğrenci'], note: 'Merhaba' }), { ok: true, status: 'added' });
  assert.equal(g.book[LIST].length, 3, 'form sekmesine dokunulmaz'); const r = g.book[EXTRA].at(-1); assert.deepEqual(plain(r.slice(1)), ['yeni@example.com', 'Yeni Okur', 'Tasarım, Öğrenci', 'Web sitesi', 'Merhaba', 'EVET']);
  assert.equal(g.mail.length, 0); assert.equal(g.ctx.runDailyIntelligence().sent, 3);
});
test('Aktif adres yinelenmez; listeden çıkmış kişi yeniden başvurabilir', () => {
  const g = run(); assert.equal(signup(g, { email: 'A@example.com' }).status, 'exists'); signup(g); assert.equal(signup(g).status, 'exists'); assert.equal(g.book[EXTRA].length, 2);
  g.book[LIST][1][6] = 'HAYIR'; assert.equal(signup(g, { email: 'a@example.com' }).status, 'added');
});
test('Kayıt metni tabloda formül olarak çalışmaz', () => {
  const g = run(), seen = []; g.ctx.signupSheet(true); g.eval('this.__spy = function(f) { const o = SpreadsheetApp.openById; SpreadsheetApp.openById = function(id) { const b = o(id), s = b.getSheetByName; b.getSheetByName = function(n) { const x = s(n); if (!x) return x; const a = x.appendRow; x.appendRow = function(r) { f(r); return a.call(x, r); }; return x; }; return b; }; }'); g.ctx.__spy((r) => seen.push(plain(r)));
  signup(g, { name: '=IMPORTXML("x")', note: '+1', interests: ['@x'] }); assert.deepEqual([seen[0][2], seen[0][3], seen[0][5]].map((v) => v[0]), ["'", "'", "'"]);
  assert.equal(signup(g, { email: '=a@example.com' }).error, 'invalid_fields');
});
test('Geçersiz alan ve günlük kayıt sınırı', () => {
  const g = run(); for (const d of [{ email: 'bozuk' }, { email: '' }, { email: 'x'.repeat(250) + '@a.co' }]) assert.equal(signup(g, d).error, 'invalid_fields');
  assert.equal(signup(run({ properties: { AI_FI_V5_SIGNUPS: '2026-12-21|100' } })).error, 'busy'); assert.equal(signup(run({ userLockAvailable: false })).error, 'busy');
});
test('Kayıt, bülten çalışırken de alınır (ayrı kilit)', () => assert.equal(signup(run({ lockAvailable: false })).status, 'added'));

test('Arşivde bozuk satır diğer bültenleri etkilemez', () => {
  const g = run(), i = g.ctx.issueData({ subject: 'Sağlam', summary: 'Özet', trends: [], tip: '' }, [news()], {}); g.ctx.archiveIssue(i);
  g.book['Bültenler'].push(['Bülten 2026-12-18', '{bozuk', '{}'], ['Bülten 2026-12-17', '{"date":"2026-12-17"}', '']);
  assert.deepEqual(call(g, { action: 'list' }).issues.map((x) => x.subject), ['Sağlam']); assert.deepEqual(call(g, { action: 'issue', date: '2026-12-18' }), { ok: true, issue: null });
});
test('Uydurma çıkış kodu kayıt kilidini beklemez', () => assert.equal(call(run({ userLockAvailable: false }), { action: 'leave', token: 'A'.repeat(43) }).error, 'invalid_token'));

// ---- Duyuru ----
test('Duyuru yalnız ilk bültende görünür; test maili onu tüketmez', () => {
  const g = run(); g.ctx.sendTestEmailWithFakeData(); assert.match(g.mail[0].htmlBody, /AI Ürün Radarı yenilendi/);
  g.ctx.runDailyIntelligence(); assert.match(g.mail.at(-1).htmlBody, /AI Ürün Radarı yenilendi/); assert.match(g.mail.at(-1).body, /bu maili yanıtlayıp bize yazabilirsiniz/);
  assert.doesNotMatch(g.ctx.previewEmailWithFakeData().htmlBody, /AI Ürün Radarı yenilendi/);
});

// ---- Günlük mail sınırı ----
test('100 alıcı sınırı aşılırsa bülten iptal olmaz: sığana gider, sahibine haber verilir', () => {
  const to = Array.from({ length: 105 }, (_, i) => `o${i}@example.com`), g = run({ to }), r = g.ctx.runDailyIntelligence();
  assert.equal(r.sent, 99); assert.equal(r.over, 6); assert.match(g.mail.at(-1).subject, /Günlük mail sınırı aşıldı/); assert.equal(g.ctx.runDailyIntelligence().status, 'already_sent');
});
test('Sınıra yaklaşınca pazartesi uyarı gider, öncesinde gitmez', () => {
  for (const [n, k] of [[90, 1], [89, 0]]) { const g = run({ to: Array.from({ length: n }, (_, i) => `o${i}@example.com`) }); g.ctx.runDailyIntelligence(); assert.equal(g.mail.length, n + k); }
});
test('Dil denetimi İngilizce "and" kalıntısını yakalar', () => { const c = load().ctx; assert.ok(c.languageIssues('Anthropic, Claude Opus 5.6 and Claude Sonnet 5.6\'yı yayımladı').length); assert.equal(c.languageIssues('Android ve Command modelleri yayımlandı').length, 0); });
test('Site anahtarı bir kez üretilir ve günlüğe yazılmaz', () => {
  const g = run({ properties: { SITE_SECRET: '' } }); g.ctx.setupSiteSecret(); const v = g.ctx.siteSecret(); assert.match(v, /^[0-9a-f]{64}$/);
  g.ctx.setupSiteSecret(); assert.equal(g.ctx.siteSecret(), v); assert.ok(!g.logs.join('').includes(v));
});
test('Yalnız e-postayla kayıt olunabilir', () => { const g = run(); assert.equal(signup(g, { name: '' }).status, 'added'); assert.equal(g.book[EXTRA].at(-1)[2], ''); });
test('Siteden onaylanan okur bülteni alır; iki sekmedeki aynı adrese tek mail gider', () => {
  const g = run(); signup(g); g.book[EXTRA].at(-1)[6] = 'EVET'; g.book[EXTRA].push(['', 'a@example.com', '', '', '', '', 'EVET']); g.mail.length = 0;
  assert.equal(g.ctx.runDailyIntelligence().sent, 3); assert.deepEqual(g.mail.map((m) => m.to).sort(), ['a@example.com', 'b@example.com', 'yeni@example.com']);
});

test('Tablo kimliği eksikse bülten gitmez ve sahibine nedeni yazılır', () => {
  const g = run({ properties: { MAIL_LIST_SHEET_ID: '', AI_FI_V5_RETRY: '2026-12-21|2' } }); try { g.ctx.runDailyIntelligence(); } catch (e) { assert.match(e.message, /MAIL_LIST_SHEET_ID/); }
  assert.ok(g.mail.length && g.mail.every((m) => m.to === 'iletisim@example.com')); assert.match(g.mail[0].body, /MAIL_LIST_SHEET_ID/); assert.match(g.ctx.checkSystem().checks.MAIL_LIST_SHEET_ID, /HATA/);
});

// ---- Listeden çıkma ----
const leaveLink = (m) => m.htmlBody.match(/https:\/\/radar\.example\.com\/cik\?k=([\w-]{43})"/)?.[1];
test('Her okur kendine özel çıkış bağlantısı alır; bağlantı yalnız onu çıkarır', () => {
  const g = run(); g.ctx.runDailyIntelligence(); const [a, b] = g.mail.map(leaveLink); assert.ok(a && b && a !== b);
  for (const m of g.mail) { assert.doesNotMatch(m.htmlBody + m.body, /LISTEDEN_CIK/); assert.ok(m.body.includes(leaveLink(m))); assert.ok(!leaveLink(m).includes('example')); }
  assert.deepEqual(call(g, { action: 'leave', token: a }), { ok: true }); assert.deepEqual(plain(g.ctx.getMailListFromSheet()), ['b@example.com']); assert.equal(call(g, { action: 'leave', token: a }).ok, true);
});
test('Uydurma çıkış kodu kimseyi çıkarmaz', () => { const g = run(); for (const token of ['', 'x', 'A'.repeat(43), null, { a: 1 }]) assert.equal(call(g, { action: 'leave', token }).error, 'invalid_token'); assert.equal(g.ctx.getMailListFromSheet().length, 2); });
test('Çıkan okur iki sekmede de HAYIR olur ve yeniden başvurabilir', () => {
  const g = run(); signup(g); g.book[EXTRA].at(-1)[6] = 'EVET'; const token = g.ctx.leaveToken('yeni@example.com'); assert.equal(call(g, { action: 'leave', token }).ok, true);
  assert.equal(g.book[EXTRA].at(-1)[6], 'HAYIR'); assert.equal(signup(g).status, 'added');
});
test('Site bağlı değilken ve test maillerinde çıkış e-postayla yapılır', () => {
  const g = run({ properties: { SITE_URL: '' } }); g.ctx.runDailyIntelligence(); assert.match(g.mail[0].htmlBody, /mailto:iletisim@example\.com/); assert.doesNotMatch(g.mail[0].htmlBody, /LISTEDEN_CIK|\/cik/);
  const k = run(); k.ctx.sendTestEmailWithFakeData(); assert.doesNotMatch(k.mail[0].htmlBody, /LISTEDEN_CIK|\/cik/);
});
test('Arşive yazılamazsa bülten gider ve sahibine haber verilir', () => {
  const g = run(); g.eval('const __o = SpreadsheetApp.openById; SpreadsheetApp.openById = function(id) { const b = __o(id); b.insertSheet = function() { throw new Error("yetki yok"); }; return b; }');
  assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.match(g.mail.at(-1).subject, /siteye eklenemedi/); assert.match(g.mail[0].htmlBody, /radar\.example\.com\/cik\?k=[\w-]{43}"/); assert.doesNotMatch(g.mail[0].htmlBody, /\/bulten\//);
});

// ---- Kesinti ve yarış durumları ----
test('Temizlik yarıda kesilirse aynı bülten ikinci kez gitmez', () => {
  const g = run(); let n = 0; g.ctx.__say = () => ++n;
  g.eval('const __p = props; props = function() { const p = __p(); return Object.assign({}, p, {deleteProperty: function(k) { if (/^AI_FI_V4_(DATA|SENT)_/.test(k) && __say() === 2) throw new Error("servis kesildi"); return p.deleteProperty(k); }}); }');
  assert.throws(() => g.ctx.runDailyIntelligence(), /servis kesildi/); assert.equal(g.mail.length, 2);
  assert.equal(g.ctx.runDailyIntelligence().status, 'already_sent'); assert.equal(g.mail.length, 2);
});
test('Geçici okuma hatası bekleyen bülteni sildirmez', () => {
  const g = load({ properties: { AI_FI_V4_PENDING: '{"prefix":"x","count":1}' } });
  g.eval('const __p = props; props = function() { return Object.assign({}, __p(), {getProperties: function() { throw new Error("geçici hata"); }}); }');
  assert.throws(() => g.ctx.loadPending(), /geçici hata/); assert.ok(g.props.get('AI_FI_V4_PENDING'));
});
test('Eski günden kalan bozuk kayıt bugünün bültenini engellemez', () => {
  const g = run({ properties: { AI_FI_V4_PENDING: '{"date":"2026-12-18","prefix":"yok_","count":1}' } }); assert.equal(g.ctx.runDailyIntelligence().status, 'sent'); assert.equal(g.mail.length, 2);
  const k = run({ properties: { AI_FI_V4_PENDING: '{"date":"2026-12-21","prefix":"yok_","count":1}' } }); assert.equal(k.ctx.runDailyIntelligence().status, 'pending_reset');
});
test('Bülten hazırlanırken listeden çıkan okura gönderilmez', () => {
  const g = run(); g.eval('const __r = prepareDailyReport; prepareDailyReport = function() { const x = __r(); leaveList(leaveToken("a@example.com")); return x; }');
  assert.equal(g.ctx.runDailyIntelligence().sent, 1); assert.deepEqual(g.mail.map((m) => m.to), ['b@example.com']);
});
test('Gönderilen haberler kaydedilemezse sahibine haber verilir', () => {
  const g = run(); g.eval('appendLedger = function() { throw new Error("depo dolu"); }'); assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.match(g.mail.at(-1).subject, /Bellek yazılamadı/); assert.equal(g.mail.at(-1).to, 'iletisim@example.com');
});
test('Olay Defteri boyut sınırını aşmaz, en yeniler kalır', () => {
  const g = load(); g.ctx.appendLedger(Array.from({ length: 480 }, (_, i) => ['2026-12-' + (i < 240 ? '10' : '20'), 'Şirket', 'ü'.repeat(70) + i, 'ğ'.repeat(130), 'ga']));
  const L = plain(g.ctx.loadLedger()); assert.ok(Buffer.byteLength(JSON.stringify(L)) <= 100000); assert.ok(L.some((r) => r[2].endsWith('479')));
});
test('Gidemeyen kaynak uyarısı ertesi gün yeniden denenir', () => {
  const g = load({ properties: { AI_FI_V5_FEED_HEALTH: JSON.stringify({ date: '2026-12-18', days: { Cohere: 4 } }) } }); g.eval('notifyOwner = function() { return false; }');
  g.ctx.trackFeedHealth({ failed: ['Cohere'] }); assert.equal(JSON.parse(g.props.get('AI_FI_V5_FEED_HEALTH')).days.Cohere, 4);
});
test('Mail: başlıklar etiketli, her kaynak bağlantısı kendi adını taşır, haberde rozet yalnız istisnada', () => {
  const m = run().ctx.renderEmail({ subject: 'x', summary: 'y', trends: [], tip: '' }, [news(), news({ link: 'https://b.example' }, { access: 'preview' })], true);
  assert.match(m.htmlBody, /<h1 /); assert.equal((m.htmlBody.match(/<h3 /g) || []).length, 2); assert.doesNotMatch(m.htmlBody, /Kaynağı oku|Kullanıma açık/); assert.match(m.htmlBody, /Önizleme/); assert.match(m.htmlBody, /radar\.example\.com\/arsiv/);
  assert.ok(m.htmlBody.split('\n').every((x) => x.length < 6000));
});
test('Günlük sınır dolunca abone olan ve olmayan adres aynı yanıtı alır', () => {
  const g = run({ properties: { AI_FI_V5_SIGNUPS: '2026-12-21|100' } });
  assert.deepEqual(signup(g, { email: 'a@example.com' }), signup(g));
});
test('Listeden çıkmış kişi yeniden kaydolursa notunda belirtilir', () => {
  const g = run(); g.book[LIST][1][6] = 'HAYIR'; signup(g, { email: 'a@example.com', note: 'Merhaba' });
  assert.equal(g.book[EXTRA].at(-1)[5], '[Daha önce listeden çıkmıştı] Merhaba'); signup(g); assert.equal(g.book[EXTRA].at(-1)[5], '');
});
test('Mail hazırlandıktan sonra site ayarı silinirse çıkış bağlantısı mail adresine gider', () => {
  const g = run(), m = { htmlBody: '<a href="%%LISTEDEN_CIK%%">', body: '%%LISTEDEN_CIK%%' }; g.ctx.PropertiesService.getScriptProperties().deleteProperty('SITE_SECRET');
  assert.match(g.ctx.personalize(m, 'a@example.com').body, /^mailto:.+@.+\?subject=/);
});
test('Durumu boş ya da "AKTİF" olan kayıt da bülteni alır ve tabloda EVET olur; HAYIR kalır', () => {
  const g = run({ to: ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com'] }), L = g.book[LIST];
  L[1][6] = ''; L[2][6] = 'AKTİF'; L[3][6] = 'hayır'; L[4][6] = 'dondur'; L.push(['', 'bozuk', '', '', '', '', '']);
  assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.deepEqual(g.mail.map((m) => m.to), ['a@example.com', 'b@example.com']);
  assert.deepEqual(L.slice(1).map((r) => r[6]), ['EVET', 'EVET', 'hayır', 'dondur', '']);
});
test('Aynı adres formda ve sitede EVET ise tek mail gider', () => {
  const g = run(); g.ctx.signupSheet(true); for (let i = 0; i < 2; i++) g.book[EXTRA].push(['', 'A@Example.com ', '', '', '', '', 'EVET']);
  assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.equal(g.mail.filter((m) => m.to === 'a@example.com').length, 1);
});
test('Tablo düzenleme: eski sekme biçimlenir, biçim hatası kaydı ve bülteni durdurmaz', () => {
  const g = run(); g.book[EXTRA] = [['Zaman damgası', 'E-posta', 'Ad', 'İlgi alanları', 'Nereden', 'Not', 'AKTİF Mİ?'], ['', 'x@example.com', '', '', '', '', 'AKTİF']];
  g.ctx.tidySheetNow(); assert.equal(g.book[EXTRA][1][6], 'EVET'); assert.match(g.logs.join(' '), /EVET yazılan kayıt: 1\. Görünüm: yenilendi\. Aktif alıcı: 3/); assert.equal(g.mail.length, 0);
  const k = run(); k.eval('SpreadsheetApp.newDataValidation = function() { throw new Error("biçim yok"); }'); assert.equal(signup(k).status, 'added'); assert.equal(k.ctx.runDailyIntelligence().sent, 3);
});
