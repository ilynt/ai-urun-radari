import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, news, plain, backend, launchFeeds, rows, SHEET, MONDAY, SATURDAY } from './_helpers.mjs';
const run = (o = {}, b = {}) => { const h = backend({ feeds: launchFeeds, ...b }); const g = load({ fetch: h, ...o }); g.h = h; return g; };

test('Uçtan uca: her aboneye bir mail, tarih/defter/bellek yazılır, geçici kayıt kalmaz', () => {
  const g = run(), r = plain(g.ctx.runDailyIntelligence());
  assert.equal(r.status, 'sent'); assert.deepEqual(g.mail.map((m) => m.to), ['a@example.com', 'b@example.com']);
  assert.match(g.mail[0].subject, /^🧠 Örnek modeller yayımlandı · 21 Aralık$/); assert.equal(g.mail[0].replyTo, 'iletisim@example.com');
  assert.equal(g.props.get('AI_FI_V4_LAST_DATE'), '2026-12-21'); assert.ok(!Object.keys(g.props.all()).some((k) => /DATA|SENT|PENDING/.test(k)));
  assert.ok(plain(g.ctx.loadLedger()).some((x) => x[2] === 'Alpha 1'));
});
test('Aynı gün ikinci çalıştırma mail göndermez', () => { const g = run(); g.ctx.runDailyIntelligence(); assert.equal(g.ctx.runDailyIntelligence().status, 'already_sent'); assert.equal(g.mail.length, 2); });
test('Ertesi gün aynı haber yeniden gönderilmez', () => {
  const g = run(); g.ctx.runDailyIntelligence(); const p = g.props.all(); const n = run({ now: '2026-12-22T15:00:00Z', properties: p });
  assert.equal(n.ctx.runDailyIntelligence().status, 'no_news'); assert.ok(!n.mail.some((m) => /^[ab]@/.test(m.to)));
});
test('Hafta sonu ve kilit: hiçbir şey yapılmaz', () => {
  for (const [o, s] of [[{ now: SATURDAY }, 'weekend'], [{ lockAvailable: false }, 'locked']]) { const g = run(o); assert.equal(g.ctx.runDailyIntelligence().status, s); assert.equal(g.mail.length + g.fetches.length, 0); }
});
test('İstanbul\'da cumartesi olan cuma gecesi (UTC) gönderim yok', () => assert.equal(run({ now: '2026-12-18T22:30:00Z' }).ctx.runDailyIntelligence().status, 'weekend'));
test('Haber yoksa aboneye boş mail gitmez, sahibine bilgi gider', () => { const g = run({}, { feeds: {} }); assert.equal(g.ctx.runDailyIntelligence().status, 'no_news'); assert.deepEqual(g.mail.map((m) => m.to), ['iletisim@example.com']); });
test('Anahtar yoksa haberler "görüldü" sayılıp kaybolmaz, hata görünür', () => {
  const g = run({ properties: { OPENAI_KEY: '' } }); assert.throws(() => g.ctx.runDailyIntelligence(), /OPENAI_KEY/); assert.equal(g.props.get('AI_FI_V4_SEEN_0'), null);
});
test('Hata: önce iki kez yeniden deneme kurulur, sonra sahibine uyarı gider (v3.1 sessizce kayboluyordu)', () => {
  const g = run({}, { fail: (r) => (r.url.includes('api.openai') ? { status: 500, body: '{}' } : null) });
  for (let i = 0; i < 2; i++) { assert.throws(() => g.ctx.retryDailyIntelligence()); assert.equal(g.mail.length, 0); assert.equal(g.triggers.filter((t) => t.getHandlerFunction() === 'retryDailyIntelligence').length, 1); }
  assert.throws(() => g.ctx.retryDailyIntelligence()); assert.equal(g.mail.length, 1); assert.match(g.mail[0].subject, /Bülten gönderilemedi/); assert.equal(g.triggers.length, 0);
});
test('Gönderim yarıda kesilirse devamında kimse ikinci mail almaz', () => {
  const g = run({ to: ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com'] }), send = g.ctx.MailApp.sendEmail; let n = 0;
  g.eval('var __n = 0; const __a = assertTime; assertTime = function(ms) { if (ms === 8000 && ++__n === 3) throw new Error("süre"); return __a(ms); }');
  assert.throws(() => g.ctx.runDailyIntelligence(), /süre/); assert.equal(g.mail.length, 2); g.eval('assertTime = __a');
  const before = g.h.calls.length; assert.equal(g.ctx.runDailyIntelligence().status, 'sent'); assert.equal(g.h.calls.length, before, 'model yeniden çağrılmaz');
  assert.deepEqual(g.mail.map((m) => m.to).sort(), ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com']);
});
test('Cumadan yarım kalan bülten pazartesi gönderilmez; pazartesinin bülteni gider (v4.2 hatası)', () => {
  const f = run({ now: '2026-12-18T15:00:00Z' }); f.ctx.savePending({ date: '2026-12-18', message: { subject: 'CUMA', body: 'x', htmlBody: 'x' }, recipients: [], hashes: [], ledger: [] });
  const g = run({ properties: f.props.all() }); assert.equal(g.ctx.runDailyIntelligence().status, 'sent'); assert.ok(g.mail.every((m) => !/CUMA/.test(m.subject))); assert.equal(g.mail.length, 2);
});
test('Bozuk bekleyen kayıt sistemi kilitlemez (v4.2 hatası)', () => {
  const g = run({ properties: { AI_FI_V4_PENDING: '{bozuk' } }); assert.equal(g.ctx.runDailyIntelligence().status, 'pending_reset');
  const n = run({ now: '2026-12-22T15:00:00Z', properties: g.props.all() }, { feeds: { 'openai.com/news': [{ title: 'Beta 2 LAUNCH', link: 'https://openai.example/b', description: 'x '.repeat(200), pubDate: '2026-12-22T09:00:00Z' }] } }); assert.equal(n.ctx.runDailyIntelligence().status, 'sent');
});
test('Tek hatalı alıcı diğerlerini engellemez', () => {
  const g = run(); const s = g.ctx.MailApp.sendEmail; g.ctx.MailApp.sendEmail = (m) => { if (m.to === 'a@example.com') throw new Error('geçersiz'); return s(m); };
  const r = g.ctx.runDailyIntelligence(); assert.equal(r.sent, 1); assert.equal(r.failed, 1); assert.ok(g.mail.some((m) => /Bazı alıcılara/.test(m.subject)));
});
test('Kota yetmezse gönderim başlamaz', () => { const g = run({ mailQuota: 1 }); assert.throws(() => g.ctx.runDailyIntelligence(), /kotası yetersiz/); assert.equal(g.mail.length, 0); });
test('Alıcı listesi: yinelenen, pasif ve geçersiz adres elenir', () => {
  const x = [...rows(['A@example.com ', 'a@example.com', 'bozuk', 'c@d']), ...rows(['p@example.com'], 'HAYIR').slice(1)]; assert.deepEqual(plain(load().ctx.recipientsFromRows(x)), ['a@example.com']);
});
test('Yer bulamayan güçlü haber ertesi güne kalır, elenen haber hatırlanır', () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ title: `Model${i} 1 LAUNCH`, link: 'https://openai.example/' + i, description: 'available '.repeat(50), pubDate: '2026-12-21T09:00:00Z' }));
  const g = run({}, { feeds: { 'openai.com/news': [...items, launchFeeds['openai.com/news'][1]] } }); g.eval('CONFIG.MAX_ITEMS = 2; CONFIG.MAX_PER_COMPANY = 9');
  const r = g.ctx.prepareDailyReport(); assert.equal(r.items.length, 2); assert.equal(new Set(plain(r.rememberHashes)).size, (2 + 1) * 2);
});
test('Model kapanmışsa yedek modele geçilir', () => {
  const g = run({}, { fail: (r) => { if (!r.url.includes('api.openai')) return null; return JSON.parse(r.payload).model === 'gpt-5.4' ? { status: 404, body: JSON.stringify({ error: { code: 'model_not_found' } }) } : null; } });
  assert.equal(g.ctx.runDailyIntelligence().status, 'sent');
});
test('Kota/anahtar hatası boşuna yeniden denenmez ve ham mesaj günlüğe yazılmaz', () => {
  const g = run({}, { fail: (r) => (r.url.includes('api.openai') ? { status: 401, body: JSON.stringify({ error: { code: 'invalid_api_key', message: 'sk-gizli' } }) } : null) });
  assert.throws(() => g.ctx.runDailyIntelligence(), /geçerli değil/); assert.ok(!g.logs.join().includes('sk-gizli'));
});
test('Eksik kimlikli model yanıtı reddedilip yeniden istenir', () => {
  let n = 0; const g = load({ fetch: backend({ handlers: { event_match: (inp) => ({ items: n++ ? inp.candidates.map((c) => ({ id: c.id, sameAs: c.id, sentRef: -1 })) : [] }) } }) });
  assert.equal(g.ctx.resolveEvents([news()]).events.length, 1); assert.equal(n, 2); assert.match(g.logs.join(), /sonuç sayısı hatalı/);
});
test('Kaynağa aykırı metin bir kez düzelttirilir, düzelmezse haber çıkarılır', () => {
  let drafts = 0; const g = load({ fetch: backend({ handlers: { turkish_editor: (inp) => { drafts++; return { items: inp.map((x) => ({ id: x.id, title: 'OpenAI, Demo 1 modelini yayımladı', summary: 'Model eskisinden yüzde 77 daha hızlı ve bugün kullanıma sunuldu.', why: '' })) }; } } }) });
  assert.equal(g.ctx.writeTurkish([news()]).length, 0); assert.equal(drafts, 2); assert.match(g.logs.join(), /Kaynakta olmayan sayı: 77/);
});
test('Dayanaksız "neden önemli" cümlesi atılır, haber kalır', () => {
  const g = load({ fetch: backend({ handlers: { turkish_editor: (inp) => ({ items: inp.map((x) => ({ id: x.id, title: 'OpenAI, Demo 1 modelini yayımladı', summary: 'Demo 1 bugünden itibaren yüzde 40 daha ucuza kullanılabiliyor.', why: 'Rakiplerini geride bırakıyor.' })) }),
    fact_check: (inp) => ({ items: inp.map((x) => ({ id: x.id, problems: x.text.why ? [{ type: 'unsupported', field: 'why', detail: 'kaynakta yok' }] : [] })) }) } }) });
  const r = g.ctx.writeTurkish([news()]); assert.equal(r.length, 1); assert.equal(r[0].text.why, '');
});
test('Önizleme kısıtını atlayan metin düzeltmeye gönderilir', () => { const r = load().ctx.localReview(news({}, { access: 'preview' }), { title: 'OpenAI, Demo 1 modelini yayımladı', summary: 'Demo 1 bugünden itibaren kullanılabiliyor.', why: '' }); assert.equal(r.severity, 2); });
test('Rapor: tek şirkete dayanan eğilim ve klişe özet yayımlanmaz', () => {
  const g = load({ fetch: backend({ handlers: { daily_report: () => ({ subject: 'Demo çıktı', summary: 'Bu gelişmeler rekabet avantajı sağlıyor.', summaryItemIds: [0], trends: [{ text: 'OpenAI iki model yayımladı.', itemIds: [0, 1] }], tip: '', tipItemIds: [] }) } }) });
  const r = g.ctx.generateReport([news(), news({ link: 'https://x/2' })]); assert.equal(r.trends.length, 0); assert.doesNotMatch(r.summary, /rekabet/); assert.match(r.summary, /Demo 1/);
});
test('Rapor modeli çalışmazsa bülten doğrulanmış başlıklarla çıkar', () => { const g = run({}, { handlers: { daily_report: () => ({ status: 500, body: '{}' }) } }); assert.equal(g.ctx.runDailyIntelligence().status, 'sent'); assert.match(g.mail[0].body, /Alpha 1/); });
test('Görünüm: öne çıkan haber düz metinde de var, tarih Türkçe, zararlı başlık kaçışlı', () => {
  const g = load(), m = g.ctx.renderEmail({ subject: 'x', summary: 'y', trends: [], tip: '' }, [news({ text: { title: '<script>alert(1)</script>', summary: 's', why: '' } }), news({ link: 'https://b' })]);
  assert.match(m.body, /Öne çıkan\n-+\n\n\* <script>/); assert.match(m.htmlBody, /21 Aralık 2026 Pazartesi/); assert.doesNotMatch(m.htmlBody, /<script>/); assert.doesNotMatch(m.htmlBody + m.body, /December|undefined|null/);
});
test('Görünüm: 12 uzun haber Gmail kırpma sınırının (102 KB) çok altında', () => {
  const t = { title: 'ş'.repeat(95), summary: 'ğ'.repeat(340), why: 'ı'.repeat(190) }, m = load().ctx.renderEmail({ subject: 'x', summary: 'ö'.repeat(460), trends: ['ü'.repeat(260), 'ü'.repeat(260)], tip: 'ç'.repeat(280) }, Array.from({ length: 12 }, () => news({ text: t, link: 'https://news.google.com/' + 'a'.repeat(500) })));
  assert.ok(Buffer.byteLength(m.htmlBody) < 70000, String(Buffer.byteLength(m.htmlBody)));
});
test('CONTACT_EMAIL yoksa mail bozulmaz; adres yerine yanıt önerilir', () => { const m = load({ properties: { CONTACT_EMAIL: '' } }).ctx.previewEmailWithFakeData(); assert.equal(m.replyTo, undefined); assert.match(m.htmlBody, /bu maili yanıtlayın/); assert.doesNotMatch(m.htmlBody, /mailto:/); });
test('Test işlevleri yalnız TEST_EMAIL\'e gönderir, belleğe dokunmaz (v3.1 tüm abonelere gönderiyordu)', () => {
  for (const f of ['sendTestEmailWithFakeData', 'sendTestEmailWithLiveData', 'testRunNow']) { const g = run(), before = g.props.all(); g.ctx[f](); assert.ok(g.mail.every((m) => m.to === 'test@example.com')); assert.deepEqual(g.props.all(), before); }
});
test('Ölü kaynak 5. GÜNDE bir kez bildirilir; aynı günkü denemeler sayılmaz', () => {
  let p = {}, mails = 0; for (let d = 7; d < 15; d++) { const g = load({ now: '2026-12-' + String(d).padStart(2, '0') + 'T15:00:00Z', properties: p }); g.ctx.trackFeedHealth({ failed: ['X'] }); g.ctx.trackFeedHealth({ failed: ['X'] }); mails += g.mail.length; if (d === 10) assert.equal(mails, 0); p = g.props.all(); } assert.equal(mails, 1);
});
test('Tetikleyici: İstanbul saatiyle, tek, başkalarınınkine dokunmaz', () => { const g = load(); g.ctx.ScriptApp.newTrigger('baskaIs').timeBased().create(); g.ctx.installDailyTrigger(); g.ctx.installDailyTrigger(); assert.equal(g.triggers.length, 2); assert.equal(g.triggers.find((t) => t.getHandlerFunction() === 'runDailyIntelligence').spec.tz, 'Europe/Istanbul'); });
test('checkSystem hiçbir şey yazmaz, ağa çıkmaz', () => { const g = run(), b = g.props.all(), r = plain(g.ctx.checkSystem()); assert.equal(r.checks.aktifAlici, 2); assert.equal(g.fetches.length + g.mail.length, 0); assert.deepEqual(g.props.all(), b); });
test('İstek yalnız haber metni taşır; abone adresi modele gitmez', () => { const g = run(); g.ctx.runDailyIntelligence(); assert.ok(!g.h.calls.some((x) => /example\.com/.test(JSON.stringify(x.input)))); });
test('Mail çok büyürse gönderim çökmez, en düşük puanlı haber çıkarılır', () => {
  const m = load().ctx.renderEmail({ subject: 'x', summary: 'y', trends: [], tip: '' }, Array.from({ length: 12 }, (_, i) => news({ link: 'https://a.com/' + 'a'.repeat(9000) + i }))); assert.ok(Buffer.byteLength(m.htmlBody) <= 98000);
});
test('Tanınmayan konu etiketi haberi mailden düşürmez', () => { const m = load().ctx.renderEmail({ subject: 'x', summary: 'y', trends: [], tip: '' }, [news(), news({ text: { title: 'Kaybolmayan haber', summary: 's', why: '' } }, { topic: 'research' })]); assert.match(m.htmlBody, /Kaybolmayan haber/); assert.match(m.body, /Kaybolmayan haber/); });
test('Klişe özet hiçbir yoldan maile sızmaz', () => { const g = load({ fetch: backend({ handlers: { daily_report: () => ({ subject: 'Demo çıktı', summary: 'Bugün iki yeni model yayımlandı.', summaryItemIds: [0], trends: [], tip: 'x'.repeat(400), tipItemIds: [0] }) } }) }); assert.doesNotMatch(g.ctx.generateReport([news()]).summary, /^Bugün/); });

// ---- Bağımsız inceleme bulguları ----
const four = ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com', 'e@example.com'];
test('Mail servisi yarıda çökerse kalan aboneler kaybolmaz: durur, yeniden denenir, herkes bir mail alır', () => {
  const g = run({ to: four }), s = g.ctx.MailApp.sendEmail; let down = true;
  g.ctx.MailApp.sendEmail = (m) => { if (down && g.mail.length >= 2) throw new Error('servis yok'); return s(m); };
  assert.throws(() => g.ctx.runDailyIntelligence(), /Mail servisi/); assert.equal(g.mail.length, 2); assert.equal(g.props.get('AI_FI_V4_LAST_DATE'), null);
  assert.equal(g.triggers.filter((x) => x.getHandlerFunction() === 'retryDailyIntelligence').length, 1); down = false;
  assert.equal(g.ctx.retryDailyIntelligence().status, 'sent'); assert.deepEqual(g.mail.map((m) => m.to).sort(), four); assert.equal(g.triggers.length, 0);
});
test('Kilit doluysa bülten kaybolmaz: yeniden deneme kurulur', () => { const g = run({ lockAvailable: false }); g.ctx.runDailyIntelligence(); assert.equal(g.triggers.length, 1); });
test('Yazımda elenen haber "görüldü" sayılmaz; hepsi elenirse gün kapatılmaz', () => {
  const g = run({}, { handlers: { fact_check: (inp) => ({ items: inp.map((x) => ({ id: x.id, problems: [{ type: 'unsupported', field: 'title', detail: 'x' }] })) }) } });
  assert.throws(() => g.ctx.runDailyIntelligence(), /hiçbiri/); assert.equal(g.props.get('AI_FI_V4_LAST_DATE'), null); assert.equal(g.triggers.length, 1);
});
test('Kaynak uyarısı abonelerin mail kotasını yemez', () => {
  const g = run({ mailQuota: 2, properties: { AI_FI_V5_FEED_HEALTH: JSON.stringify({ date: '2026-12-18', days: { Cohere: 4 } }) } }, { fail: (r) => (r.url.includes('feed_cohere') ? { status: 410, body: '' } : null) });
  assert.equal(g.ctx.runDailyIntelligence().sent, 2);
});
test('Gönderimden sonra kesilirse yeniden deneme deftere aynı satırı iki kez yazmaz, mail göndermez', () => {
  const g = run(); g.eval('const __c = clearPending; let __k = 0; clearPending = function() { if (props().getProperty(CONFIG.PENDING_KEY) && !__k++) throw new Error("kesildi"); return __c(); }');
  assert.throws(() => g.ctx.runDailyIntelligence(), /kesildi/); const n = g.mail.length; g.ctx.runDailyIntelligence(); assert.equal(g.mail.length, n);
  assert.equal(plain(g.ctx.loadLedger()).filter((x) => x[2] === 'Alpha 1').length, 1); assert.equal(g.props.get('AI_FI_V4_PENDING'), null);
});
test('Kalıcı model hatasında gereksiz bekleme yok', () => {
  const g = load({ fetch: backend({ fail: () => ({ status: 400, body: JSON.stringify({ error: { code: 'context_length_exceeded' } }) }) }) }); assert.throws(() => g.ctx.resolveEvents([news()])); assert.ok(g.fetches.length <= 2, String(g.fetches.length));
});
test('Denetlenemeyen düzeltme, uydurma bulunan metnin yerine yayımlanmaz', () => {
  let n = 0; const g = load({ fetch: backend({ handlers: { fact_check: (inp) => (n++ ? { status: 400, body: JSON.stringify({ error: { code: 'model_not_found' } }) } : { items: inp.map((x) => ({ id: x.id, problems: [{ type: 'unsupported', field: 'summary', detail: 'uydurma' }] })) }) } }) });
  assert.equal(g.ctx.writeTurkish([news()]).length, 0);
});
test('Düzeltme turu çökerse temiz haberler yine yayımlanır', () => {
  let n = 0; const g = load({ fetch: backend({ handlers: { turkish_editor: (inp) => (n++ ? { status: 400, body: JSON.stringify({ error: { code: 'model_not_found' } }) } : { items: inp.map((x) => ({ id: x.id, title: x.id ? 'Kısa' : 'OpenAI, Demo 1 modelini yayımladı', summary: 'Demo 1 bugünden itibaren yüzde 40 daha ucuza kullanılabiliyor.', why: '' })) }) } }) });
  assert.equal(g.ctx.writeTurkish([news(), news({ link: 'https://x/2' })]).length, 2);
});
test('Tek bozuk makale adresi diğer sayfaların okunmasını engellemez', () => {
  const g = load({ fetch: (r) => { if (r.url.includes('bozuk')) throw new Error('DNS'); return { body: '<p>' + 'Uzun ve gerçek bir makale paragrafı burada. '.repeat(20) + '</p>' }; }, fetchAll: () => { throw new Error('DNS'); } });
  const e = [news({ summary: '', link: 'https://bozuk.example/1' }), news({ summary: '', link: 'https://saglam.example/2' })]; g.ctx.enrichEvidence(e); assert.equal(e[0].summary, ''); assert.ok(e[1].summary.length > 300);
});
test('Her ağ isteğinde zaman aşımı vardır (varsayılan 6 dakika tüm çalışmayı yutar)', () => {
  const seen = []; const g = run(); const U = g.ctx.UrlFetchApp, f = U.fetchAll; U.fetchAll = (r) => { r.forEach((x) => seen.push(x.timeoutSeconds)); return f(r); };
  g.ctx.runDailyIntelligence(); assert.ok(seen.length > 40); assert.ok(seen.every((x) => x > 0 && x <= 90));
});
test('Özet kaynağa aykırıysa güvenli karşılığı yayımlanır, şüpheli öneri çıkarılır', () => {
  const g = load({ fetch: backend({ handlers: { daily_report: () => ({ subject: 'Demo 1 yayımlandı', summary: 'OpenAI, Demo 1 ile Google modelini geride bıraktı.', summaryItemIds: [0], trends: [], tip: 'Demo 1 ile kısa bir belge özetleyip sonucu karşılaştırın.', tipItemIds: [0] }),
    fact_check: (inp) => ({ items: inp.map((x) => ({ id: x.id, problems: [{ type: 'unsupported', field: 'summary', detail: 'karşılaştırma yok' }, { type: 'unsupported', field: 'why', detail: 'x' }] })) }) } }) });
  const r = g.ctx.generateReport([news()]); assert.doesNotMatch(r.summary, /Google/); assert.equal(r.tip, ''); assert.match(r.summary, /Demo 1/);
});
test('Yalnız başlığı bilinen haber "Kısa kısa" bölümünde tek satırdır; dolgu özet yazılmaz', () => {
  const g = load({ fetch: backend() }), r = g.ctx.writeTurkish([news(), news({ link: 'https://x/2', summary: '', sourceType: 'aggregator', publisher: 'Reuters' })]); assert.equal(r[1].brief, true); assert.equal(r[1].text.summary, '');
  const m = g.ctx.renderEmail({ subject: 'x', summary: 'y', trends: [], tip: '' }, r); assert.match(m.htmlBody, /Kısa kısa/); assert.match(m.body, /Kısa kısa\n-+\n\n\* OpenAI, [^\n]+\(Reuters\)\n/);
});
