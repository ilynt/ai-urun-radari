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
test('Siteden kayıt onay bekler; onaylanmadan bülten gitmez', () => {
  const g = run(); assert.deepEqual(signup(g, { email: ' Yeni@Example.com ', interests: ['Tasarım', 'Öğrenci'], note: 'Merhaba' }), { ok: true, status: 'pending' });
  assert.equal(g.book[LIST].length, 3, 'form sekmesine dokunulmaz'); const r = g.book[EXTRA].at(-1); assert.deepEqual(plain(r.slice(1)), ['yeni@example.com', 'Yeni Okur', 'Tasarım, Öğrenci', 'Web sitesi', 'Merhaba', '']);
  assert.deepEqual(plain(g.ctx.getMailListFromSheet()), ['a@example.com', 'b@example.com']); r[6] = 'EVET'; assert.ok(plain(g.ctx.getMailListFromSheet()).includes('yeni@example.com'));
  assert.equal(g.mail.length, 1); assert.equal(g.mail[0].to, 'iletisim@example.com'); assert.doesNotMatch(g.mail[0].body, /yeni@/);
});
test('Aktif ya da bekleyen adres yinelenmez; listeden çıkmış kişi yeniden başvurabilir', () => {
  const g = run(); assert.equal(signup(g, { email: 'A@example.com' }).status, 'exists'); signup(g); assert.equal(signup(g).status, 'exists'); assert.equal(g.book[EXTRA].length, 2);
  g.book[LIST][1][6] = 'HAYIR'; assert.equal(signup(g, { email: 'a@example.com' }).status, 'pending');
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
test('Kayıt bildirimi abonelerin mail kotasını yemez', () => { const g = run({ mailQuota: 6 }); assert.equal(signup(g).status, 'pending'); assert.equal(g.mail.length, 0); });
test('Kayıt, bülten çalışırken de alınır (ayrı kilit)', () => assert.equal(signup(run({ lockAvailable: false })).status, 'pending'));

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
test('Yalnız e-postayla kayıt olunabilir', () => { const g = run(); assert.equal(signup(g, { name: '' }).status, 'pending'); assert.equal(g.book[EXTRA].at(-1)[2], ''); });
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
  assert.equal(g.book[EXTRA].at(-1)[6], 'HAYIR'); assert.equal(signup(g).status, 'pending');
});
test('Site bağlı değilken ve test maillerinde çıkış e-postayla yapılır', () => {
  const g = run({ properties: { SITE_URL: '' } }); g.ctx.runDailyIntelligence(); assert.match(g.mail[0].htmlBody, /mailto:iletisim@example\.com/); assert.doesNotMatch(g.mail[0].htmlBody, /LISTEDEN_CIK|\/cik/);
  const k = run(); k.ctx.sendTestEmailWithFakeData(); assert.doesNotMatch(k.mail[0].htmlBody, /LISTEDEN_CIK|\/cik/);
});
test('Arşive yazılamazsa bülten gider ve sahibine haber verilir', () => {
  const g = run(); g.eval('const __o = SpreadsheetApp.openById; SpreadsheetApp.openById = function(id) { const b = __o(id); b.insertSheet = function() { throw new Error("yetki yok"); }; return b; }');
  assert.equal(g.ctx.runDailyIntelligence().sent, 2); assert.match(g.mail.at(-1).subject, /siteye eklenemedi/); assert.match(g.mail[0].htmlBody, /mailto:/);
});
