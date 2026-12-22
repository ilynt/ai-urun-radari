import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, news, fact, plain, rssXml, atomXml, backend, MONDAY } from './_helpers.mjs';
const g = load(), c = g.ctx;
const eq = (a, b, m) => assert.deepEqual(plain(a), b, m);

// ---- Toplama ----
for (const [name, input, want] of [
  ['kaçışlı HTML', '&lt;p&gt;A &amp;amp; B&lt;/p&gt;', 'A & B'], ['script/style', '<style>x{}</style>M<script>alert(1)</script>N', 'M N'],
  ['sayısal varlık', '&#8217;&#x1F600;', '’😀'], ['küçüktür işareti korunur', 'hız &lt; 5 ms', 'hız < 5 ms'], ['boş', null, ''], ['bozuk vekil çift atılır', 'a&#xD800;b', 'ab']
]) test('stripHtml: ' + name, () => assert.equal(c.stripHtml(input), want));
for (const [name, a, b] of [['utm ve www', 'https://www.a.com/x/?utm_source=q&b=2&a=1#k', 'https://a.com/x?a=1&b=2'], ['http→https', 'http://A.com/y', 'https://a.com/y'], ['javascript reddedilir', 'javascript:alert(1)', ''], ['tırnaklı adres reddedilir', 'https://a.com/"onx', '']])
  test('canonicalUrl: ' + name, () => assert.equal(c.canonicalUrl(a), b));
test('RSS: BOM ve baştaki boşluk ayrıştırmayı bozmaz', () => assert.equal(c.parseRssXml('\uFEFF\n' + rssXml([{ title: 'A', link: 'https://a.com', pubDate: MONDAY }])).length, 1));
test('Atom: href olmayan link sonraki kayıtları kaybettirmez', () => {
  const x = atomXml([{ title: 'A', link: 'https://a.com/1', updated: MONDAY }, { title: 'B', link: 'https://a.com/2', updated: MONDAY }]).replace('<link rel="alternate" href="https://a.com/1"/>', '<link rel="self"/>');
  const r = c.parseRssXml(x); assert.equal(r.length, 2); assert.equal(r[1].link, 'https://a.com/2');
});
test('Google News: eski kayıtlar öndeyse bile taze haber sınırdan önce süzülür', () => {
  const old = Array.from({ length: 40 }, (_, i) => ({ title: 'Eski haber numara ' + i + ' - Yayın', link: 'https://news.google.com/o' + i, pubDate: '2026-11-01T00:00:00Z' }));
  const h = backend({ feeds: { 'news.google.com': [...old, { title: 'OpenAI launches Demo 1 today - Reuters', link: 'https://news.google.com/new', pubDate: '2026-12-21T09:00:00Z' }] } });
  const r = load({ fetch: h }).ctx.fetchNews().filter((n) => n.sourceType === 'aggregator');
  assert.ok(r.length >= 1); assert.equal(r[0].publisher, 'Reuters'); assert.equal(r[0].title, 'OpenAI launches Demo 1 today');
});
test('Kaynakların yarısından çoğu düşerse bülten durur', () => {
  assert.throws(() => load({ fetch: () => ({ status: 500, body: '' }) }).ctx.fetchNews(), /Kaynak kapsamı yetersiz/);
});
test('Genel kaynakta AI ile ilgisiz kayıt alınmaz', () => {
  const h = backend({ feeds: { 'whats-new/recent': [{ title: 'Amazon SQS supports 100 attributes', link: 'https://aws.com/1', pubDate: MONDAY }, { title: 'Bedrock adds a new LLM', link: 'https://aws.com/2', pubDate: MONDAY }] } });
  eq(load({ fetch: h }).ctx.fetchNews().map((n) => n.title), ['Bedrock adds a new LLM']);
});
test('articleText: menü ve çerez metni atılır, makale paragrafı alınır', () => {
  const t = c.articleText('<html><head><meta property="og:description" content="Kısa &amp; öz"></head><nav><p>' + 'menü '.repeat(30) + '</p></nav><article><p>' + 'Gerçek cümle burada duruyor. '.repeat(70) + '</p><p>We use cookies to improve this website for you and your team</p></article>');
  assert.match(t, /^Kısa & öz Gerçek/); assert.doesNotMatch(t, /menü|cookies/);
});
test('Kaynak adları benzersiz, adresler https', () => { const s = c.allSources(); assert.equal(new Set(s.map((x) => x.name)).size, s.length); s.forEach((x) => assert.match(x.url, /^https:/)); });

// ---- Bellek ve defter ----
test('Görülmüş bellek 2000 kayıtta da 9 KB sınırına takılmaz (v3.1 ~188 kayıtta çöküyordu)', () => {
  const x = load(), h = Array.from({ length: 2000 }, (_, i) => x.ctx.hash('n' + i)); x.ctx.rememberSeenHashes(h);
  assert.ok(Object.keys(x.ctx.loadSeenHashes()).length > 1800);
});
test('Bozuk bellek parçası sistemi durdurmaz', () => assert.doesNotThrow(() => load({ properties: { AI_FI_V4_SEEN_a: '{bozuk' } }).ctx.loadSeenHashes()));
test('v3.1 belleğindeki haber yeniden aday olmaz', () => {
  const n = news(), k = c.hash(n.title + '|' + n.link), x = load({ properties: { AI_FI_SEEN_HASHES: JSON.stringify({ [k]: Date.parse(MONDAY) - 1000 }) } });
  assert.equal(x.ctx.dedupeNews([n]).length, 0);
});
test('Aynı başlık iki kaynakta: resmî olan kalır', () => {
  const r = c.dedupeNews([news({ source: 'Google News: x', sourceType: 'aggregator', link: 'https://news.google.com/1' }), news()]);
  assert.equal(r.length, 1); assert.equal(r[0].sourceType, 'official');
});
test('Olay Defteri: 500 kayıt yazılır, okunur; 45 günden eski düşer; eski parça kalmaz', () => {
  const x = load({ properties: {} }); x.eval('var LEDGER_TEST = 1;');
  x.ctx.appendLedger(Array.from({ length: 499 }, (_, i) => ['2026-12-20', 'Şirket', 'Ürün ' + i, 'değişiklik '.repeat(9)]).concat([['2026-09-01', 'Eski', 'x', 'y']]));
  x.ctx.appendLedger([['2026-12-21', 'Yeni', 'z', 't']]);
  const l = plain(x.ctx.loadLedger()); assert.ok(l.some((r) => r[1] === 'Yeni')); assert.ok(!l.some((r) => r[1] === 'Eski'));
  const m = JSON.parse(x.props.get('AI_FI_V5_LEDGER')); assert.equal(Object.keys(x.props.all()).filter((k) => /^AI_FI_V5_LEDGER_/.test(k)).length, m.count);
});
test('Bozuk defter boş/başlangıç defterine döner, hata fırlatmaz', () => assert.doesNotThrow(() => load({ properties: { AI_FI_V5_LEDGER: '{"prefix":"yok","count":2}' } }).ctx.loadLedger()));
test('splitUtf8: emoji ve Türkçe harf bölünmez', () => { const t = 'ığüşöç😀'.repeat(50), p = c.splitUtf8(t, 64); assert.equal(p.join(''), t); p.forEach((x) => assert.ok(Buffer.byteLength(x) <= 64)); });

// ---- Şirket, puan ----
for (const [a, b] of [['OPENAI', 'OpenAI'], ['Google DeepMind', 'Google'], ['Amazon Web Services', 'AWS'], ['Amazon', 'Amazon'], ['GitHub', 'Microsoft'], ['NVIDIA Corporation', 'NVIDIA'], ['meta platforms, inc.', 'Meta'], ['bilinmiyor', ''], ['Belirtilmeyen geliştirici', ''], ['Örnek A.Ş.', 'Örnek A.Ş.']])
  test(`normalizeCompany: ${a} → ${b || '(boş)'}`, () => assert.equal(c.normalizeCompany(a), b));
test('Puan: önem sırası korunur ve değerler çeşitlidir', () => {
  const s = (o, k) => c.scoreFacts(fact(o), k);
  assert.ok(s({ novelty: 'new_generation', audience: 'mass' }) > s({ novelty: 'major', audience: 'mass' })); assert.ok(s({}) > s({ novelty: 'incremental' }));
  const all = new Set(); for (const n of ['new_generation', 'major', 'meaningful', 'incremental', 'trivial']) for (const a of ['mass', 'broad_developers', 'segment', 'niche']) for (const x of ['ga', 'preview', 'waitlist']) all.add(s({ novelty: n, audience: a, access: x }));
  assert.ok(all.size > 30); all.forEach((v) => assert.ok(v >= 0 && v <= 98));
});
test('Puan: sınırlı erişim ve gelecek duyurusu 74 üstüne taşmaz (tek kaynakta)', () => { for (const a of ['waitlist', 'future']) assert.ok(c.scoreFacts(fact({ novelty: 'new_generation', audience: 'mass', access: a }), 1) <= 74); });
test('Sahibi veya ürünü olmayan "ürün haberi" reddedilir', () => { for (const o of [{ company: 'bilinmiyor' }, { product: ' ' }, { changeType: 'none' }]) assert.equal(c.cleanFacts(fact(o)).category, 'other'); });

// ---- Olay eşleme ----
const match = (list, answer, props) => { const x = load({ properties: props, fetch: backend({ handlers: { event_match: (inp) => ({ items: answer(inp) }) } }) }); return x.ctx.resolveEvents(list); };
const self = (inp) => inp.candidates.map((k) => ({ id: k.id, sameAs: k.id, sentRef: -1 }));
test('Aynı sürümlü yeni ürün, model eşlemeyi kaçırsa bile birleşir', () => {
  const r = match([news({ title: 'A' }, { company: 'Meta', product: 'Örnek 7.5' }), news({ title: 'B' }, { company: 'Meta', product: 'Örnek 7.5' })], self);
  assert.equal(r.events.length, 1); assert.equal(r.events[0].related.length, 1);
});
test('Temsilci ürünün sahibidir; platforma ekleyen resmî kaynak öne geçmez', () => {
  const r = match([news({ source: 'GitHub Changelog', hintCompany: 'Microsoft', title: 'Claude in Copilot' }, { company: 'Microsoft', product: 'GitHub Copilot', changeType: 'update' }),
    news({ source: 'Anthropic', sourceType: 'mirror', hintCompany: 'Anthropic', title: 'Introducing Claude' }, { company: 'Anthropic', product: 'Claude 9' }),
    news({ source: 'TechCrunch', sourceType: 'press', hintCompany: null, title: 'Anthropic launches Claude' }, { company: 'Anthropic', product: 'Claude 9' })], (inp) => inp.candidates.map((k) => ({ id: k.id, sameAs: 0, sentRef: -1 })));
  assert.equal(r.events.length, 1); assert.equal(r.events[0].facts.company, 'Anthropic');
});
test('Defterdeki gelişmenin tekrarı elenir (v3.1: 99 günler arası tekrar)', () => {
  const x = load({ fetch: backend({ handlers: { event_match: (inp) => { const ref = inp.sent.find((x) => x.product === 'Demo 1').ref; assert.ok(!inp.sent.some((x) => x.company === 'Başka'), 'alakasız kayıt modele gitmez'); return { items: [{ id: 0, sameAs: 0, sentRef: ref }] }; } } }) });
  x.ctx.appendLedger([['2026-12-10', 'OpenAI', 'Demo 1', 'releases Demo 1'], ['2026-12-10', 'Başka', 'Alakasız', 'x']]);
  const r = x.ctx.resolveEvents([news()]); assert.equal(r.events.length, 0); assert.equal(r.repeats.length, 1);
});
test('Döngüsel sameAs yanıtı sonsuz döngü yaratmaz', () => { const r = match([news({ title: 'A' }, { product: 'P' }), news({ title: 'B' }, { product: 'Q' })], () => [{ id: 0, sameAs: 1, sentRef: -1 }, { id: 1, sameAs: 0, sentRef: -1 }]); assert.equal(r.events.length, 1); });
test('Yalnız Google News: tanınmayan tek yayın elenir, ikinci yayın veya güvenilir yayın yeter', () => {
  const a = (p, rel = []) => news({ sourceType: 'aggregator', source: 'Google News: x', publisher: p, related: rel });
  assert.equal(c.isCorroborated(a('Bilinmeyen Blog')), false); assert.equal(c.isCorroborated(a('Reuters')), true); assert.equal(c.isCorroborated(a('Blog A', [a('Blog B')])), true);
});
test('Seçim: şirket başına 3, toplam 12; 75+ haber şirket sınırına takılmaz', () => {
  const many = Array.from({ length: 6 }, (_, i) => news({ link: 'https://a/' + i }, { company: 'AWS', novelty: 'meaningful' })); assert.equal(c.selectEvents(many).length, 3);
  assert.equal(c.selectEvents(Array.from({ length: 5 }, (_, i) => news({ link: 'https://b/' + i }, { novelty: 'new_generation', audience: 'mass' }))).length, 5);
  assert.equal(c.selectEvents(Array.from({ length: 30 }, (_, i) => news({}, { company: 'S' + i }))).length, 12);
});
test('Seçim: eşik altı ve düşük güvenli haber girmez', () => assert.equal(c.selectEvents([news({}, { novelty: 'trivial', audience: 'niche' }), news({}, { confidence: 40 })]).length, 0));

// ---- Dil denetimi ----
for (const t of ['Şirket ajans özelliğini ekledi', 'Bu yazıda nasıl kurulacağını anlatıyoruz', 'Rekabet avantajı sağlıyor', 'Güncelleme 21 December günü geldi', 'Mistral, yeni modellerini açtı', 'Kullanıcı deneyimini iyileştiriyor', 'API spend düşüyor', 'Kaynak başlığına göre model çıktı'])
  test('Dil denetimi yakalar: ' + t, () => assert.ok(c.languageIssues(t).length > 0));
for (const t of ['Bu yazılım artık Windows\'ta da çalışıyor', 'Google, yeni AI ajanını yayımladı', 'OpenAI, Skydive\'ı daha çok plana açtı ve sınırı kaldırdı', 'Codex, uzun testleri arka planda çalıştırmaya başladı', 'Claude\'un ücretsiz planında varsayılan model değişti', 'Gemini API\'de fiyatlar yüzde 40 düştü'])
  test('Dil denetimi temiz metne dokunmaz: ' + t, () => assert.deepEqual(plain(c.languageIssues(t)), []));
for (const [tr, en, bad] of [['200 bin token', 'supports 200K tokens', []], ['200.000 token', '200K tokens', []], ['0,20 dolar', '$0.20 per million', []], ['iki model, 3 plan', 'two models in three plans', []], ['%45 hızlı', '40% faster', ['45']], ['4,5 kat', '4.5x faster', []], ['2027\'de geliyor', 'coming soon', ['2027']]])
  test(`Kaynaksız sayı: "${tr}" ↔ "${en}"`, () => eq(c.unsupportedNumbers(tr, en), bad));
test('Seçim: yalnız tanınmayan tek yayında görülen haber bültene girmez', () => {
  const a = (p) => news({ sourceType: 'aggregator', source: 'Google News: x', publisher: p }, { novelty: 'new_generation', audience: 'mass' });
  assert.equal(c.selectEvents([a('Bilinmeyen Blog')]).length, 0); assert.equal(c.selectEvents([a('Reuters')]).length, 1);
});
test('Başlangıç defteri ilk çalıştırmada kullanılır, ilk gönderimden sonra kalıcı deftere taşınır', () => {
  const x = load(), n = x.ctx.loadLedger().length; assert.ok(n > 50); x.ctx.appendLedger([['2026-12-21', 'Yeni', 'z', 't']]); assert.equal(x.ctx.loadLedger().length, n + 1);
});
test('normalizeText: Türkçe İ ile i aynı anahtarı üretir', () => assert.equal(c.normalizeText('OpenAI İlanı'), c.normalizeText('openai ilanı')));
test('stripHtml: çift kaçışlı etiket de temizlenir', () => assert.equal(c.stripHtml('&amp;lt;p&amp;gt;Merhaba&amp;lt;/p&amp;gt;'), 'Merhaba'));
test('canonicalUrl: içteki ikinci ? korunur', () => assert.notEqual(c.canonicalUrl('https://a.com/r?u=https://b.com/p?id=1'), c.canonicalUrl('https://a.com/r?u=https://b.com/p?id=2')));
test('Bozuk pubDate varsa dc:date kullanılır', () => { const x = '<rss xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><item><title>A</title><link>https://a.com</link><pubDate> </pubDate><dc:date>2026-12-21T10:00:00Z</dc:date></item></channel></rss>'; assert.ok(c.parseRssXml(x)[0].pubDate); });
test('Atom xhtml içerik okunur', () => { const x = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Yeni Model</div></title><link href="https://a.com"/><updated>2026-12-21T10:00:00Z</updated></entry></feed>'; assert.equal(c.parseRssXml(x)[0].title, 'Yeni Model'); });
test('mentions: "mini" Gemini içinde bulunmaz, tek harfli şirket yanlış eşleşmez', () => { assert.ok(!c.mentions('Gemini fiyat indirdi', { company: 'OpenAI', product: 'o4-mini' })); assert.ok(!c.mentions('Codex güncellendi', { company: 'X', product: 'Demo' })); assert.ok(c.mentions('OpenAI, Gemini\'ye yetişti', { company: 'OpenAI', product: 'q' })); });
test('Tek bozuk kaynak aynı gruptaki sağlam kaynakları düşürmez', () => {
  const h = backend(); const x = load({ fetch: (r) => { if (r.url.includes('openai.com/news')) throw new Error('DNS'); return h(r); }, fetchAll: (rs) => { throw new Error('DNS'); } });
  const f = x.ctx.UrlFetchApp.fetch; x.ctx.UrlFetchApp.fetch = (u, o) => { assert.ok(!('url' in o), 'fetch seçeneklerinde url olmamalı'); return f(u, o); };
  x.ctx.fetchNews(); assert.deepEqual(plain(x.eval('LAST_FETCH_STATS.failed')), ['OpenAI']);
});
test('Yarıda kesilmiş defter yazımının artıkları sonraki yazımda temizlenir', () => { const x = load({ properties: { AI_FI_V5_LEDGER_yarim_0: 'x' } }); x.ctx.appendLedger([['2026-12-21', 'A', 'b', 'c']]); assert.equal(x.props.get('AI_FI_V5_LEDGER_yarim_0'), null); });

// ---- Bağımsız inceleme bulguları ----
test('Eşleme: A~B sürümden, C~B modelden → tek olay', () => {
  const r = match([news({ title: 'A' }, { product: 'GPT-6' }), news({ title: 'B' }, { product: 'GPT-6' }), news({ title: 'C' }, { product: 'GPT-6 on Bedrock', changeType: 'update' })], (inp) => inp.candidates.map((k) => ({ id: k.id, sameAs: k.title === 'C' ? inp.candidates.find((x) => x.title === 'B').id : k.id, sentRef: -1 })));
  assert.equal(r.events.length, 1); assert.equal(r.events[0].related.length, 2);
});
test('Eşleme: defter boşken gelen sentRef 0 yeni haberi düşürmez', () => { const x = load({ fetch: backend({ handlers: { event_match: () => ({ items: [{ id: 0, sameAs: 0, sentRef: 0 }] }) } }) }); assert.equal(x.ctx.resolveEvents([news({}, { company: 'Yepyeni', product: 'Qqqq' })]).events.length, 1); });
test('Yayıncısı bilinmeyen iki Google News kaydı doğrulama sayılmaz', () => { const a = (s) => news({ sourceType: 'aggregator', source: s, publisher: '' }); assert.equal(c.isCorroborated({ ...a('Google News: x'), related: [a('Google News: y')] }), false); });
for (const [tr, en, bad] of [['200 dolar', 'two models for one million users', ['200']], ['yüzde 100', 'one of the best', ['100']], ['30 dilde, 15.04.2026\'da', 'in thirty languages on April 15, 2026', []], ['1.500 kişi', '1,500 people', []], ['2 milyar parametre', '2B parameters', []], ['400K bağlam', '400,000 tokens', []], ['GPT-5.6', 'GPT-5.6 is here', []], ['3.1 sürümü', 'version 3.1.2', ['3.1']]])
  test(`Sayı büyüklüğü: "${tr}" ↔ "${en}"`, () => eq(c.unsupportedNumbers(tr, en), bad));
for (const t of ['OpenAI, bekleme listesini açtı', 'Meta, kaynak kodunu açtı', 'OpenAI\'nin yeni aracı "agent mode" kullanıma sunuldu', 'Google\'ın "app" ve "tool" araçları yenilendi']) test('Dil denetimi doğal cümleye takılmaz: ' + t, () => assert.deepEqual(plain(c.languageIssues(t)), []));
test('Dil denetimi: kesme işareti ile tırnak arası klişeyi gizlemez', () => assert.ok(c.languageIssues('OpenAI\'nin devrim yaratan "Codex" modeli').length));
test('Erişim: "Pro planlarında" sözü henüz çıkmamış ürünü aklamaz; "planlanıyor" aklar', () => {
  assert.ok(c.accessProblem('future', { title: 'OpenAI, ajanı Pro planlarında kullanıma sundu', summary: '', why: '' })); assert.equal(c.accessProblem('future', { title: 'Özelliğin ocakta çıkması planlanıyor', summary: '', why: '' }), ''); assert.equal(c.accessProblem('waitlist', { title: 'İş ortaklarına açıldı', summary: '', why: '' }), '');
});
test('Kaynaksız sayı yalnız "neden önemli"deyse haber değil o cümle düşer', () => { const r = c.localReview(news(), { title: 'OpenAI, Demo 1 modelini yayımladı', summary: 'Demo 1 bugünden itibaren yüzde 40 daha ucuza kullanılabiliyor.', why: 'Maliyet yüzde 95 azalıyor.' }); assert.equal(r.severity, 0); assert.equal(r.draft.why, ''); });
test('Geçici okuma hatası Olay Defteri\'ni silmez', () => {
  const x = load(); x.ctx.appendLedger([['2026-12-20', 'Kalıcı', 'k', 'v']]); const P = x.ctx.PropertiesService.getScriptProperties(), g0 = P.getProperties; let n = 0; P.getProperties = () => { if (!n++) throw new Error('geçici'); return g0(); };
  assert.throws(() => x.ctx.appendLedger([['2026-12-21', 'Yeni', 'y', 'z']])); P.getProperties = g0; assert.ok(plain(x.ctx.loadLedger()).some((r) => r[1] === 'Kalıcı'));
});

// ---- Dört günlük simülasyon bulguları ----
const L21 = [['2026-12-21', 'Anthropic', 'Claude Opus 5.6, Claude Sonnet 5.6', 'releases Claude Opus 5.6 and Sonnet 5.6', 'ga'], ['2026-12-21', 'OpenAI', 'GPT-Ada 2', 'previews GPT-Ada 2', 'waitlist'], ['2026-12-21', 'Google', 'Gemini', 'adds shopping', 'ga']];
for (const [ad, f, want] of [
  ['ertesi gün yeniden anlatılan çıkış', { company: 'Anthropic', product: 'Claude Opus 5.6 and Claude Sonnet 5.6' }, 0], ['tek model adıyla', { company: 'Anthropic', product: 'Claude Sonnet 5.6' }, 0], ['kısa adla', { company: 'Anthropic', product: 'Claude 5.6' }, 0],
  ['yeni sürüm tekrar değil', { company: 'Anthropic', product: 'Claude Opus 5.7' }, -1], ['aynı modele yeni yetenek tekrar değil', { company: 'Anthropic', product: 'Claude Opus 5.6', changeType: 'update' }, -1], ['başka şirketin platformu tekrar değil', { company: 'AWS', product: 'Claude Opus 5.6' }, -1],
  ['sınırlı erişimden genel kullanıma geçiş tekrar değil', { company: 'OpenAI', product: 'GPT-Ada 2', access: 'ga' }, -1], ['sınırlı erişimde kalırsa tekrar', { company: 'OpenAI', product: 'GPT-Ada 2', access: 'waitlist' }, 1], ['sürümsüz ürün kurala girmez', { company: 'Google', product: 'Gemini' }, -1]
]) test('Defter kuralı: ' + ad, () => assert.equal(c.alreadySent(fact(f), L21), want));
test('Model tekrarı kaçırsa bile dünkü çıkış elenir', () => { const x = load({ fetch: backend() }); x.ctx.appendLedger([['2026-12-20', 'OpenAI', 'Demo 1', 'releases Demo 1', 'ga']]); assert.equal(x.ctx.resolveEvents([news()]).events.length, 0); });
test('Yalnız başlığı bilinen haber en çok 3 tane', () => { const a = Array.from({ length: 6 }, (_, i) => news({ sourceType: 'aggregator', source: 'Google News: x', publisher: 'Reuters' }, { company: 'S' + i })); assert.equal(c.selectEvents(a).length, 3); });

// ---- 22 Aralık canlı test maili bulguları ----
for (const t of ["Gemini Titanium'a kıyasla 5 kattan fazla daha az çıktı token'ı kullandı", 'Model 2 kat daha ucuz', "Moonshot AI, 1 milyon bağlamlı Kimi K3.2 Flash'ı 0,30 dolara çıkardı", 'Kimi K3.2 Flash 0,30 dolardan kullanıma sunuldu', 'Yeni model $0.30 ile geldi'])
  test('Dil denetimi yakalar: ' + t, () => assert.ok(c.languageIssues(t).length > 0));
for (const t of ["Rakibinin beşte birinden az token kullanıyor", 'Model 2 kat hızlı', '1 milyon girdi token\'ı 0,30 dolar', 'Google, planın fiyatını 20 dolara çıkardı', 'Pro planı 20 dolardan başlıyor', 'Şirket 25 milyon dolarlık yatırım aldı', 'Gözlük 299 dolardan satışa çıktı', 'Aylık 5 dolarlık plan geldi', 'Dakikası 0,02 dolardan konuşmayı yazıya döküyor'])
  test('Dil denetimi temiz metne dokunmaz: ' + t, () => assert.deepEqual(plain(c.languageIssues(t)), []));
test('Başlıktaki birimsiz fiyat, birimi özette geçse de yakalanır', () => {
  const r = c.localReview(news({ summary: 'Demo 1 costs $0.30 per million tokens. '.repeat(8) }), { title: 'OpenAI, Demo 1 modelini 0,30 dolardan kullanıma sundu', summary: 'Bu fiyat 1 milyon token başına geçerli ve bugünden itibaren uygulanıyor.', why: '' });
  assert.match(r.problems.join(), /fiyatın neye ait/);
});
const OPUS = { company: 'Anthropic', product: 'Claude Opus 5.6 and Claude Sonnet 5.6', change: 'releases Claude Opus 5.6 and Sonnet 5.6', novelty: 'new_generation' };
for (const [ad, p, want] of [
  ['Copilot\'a ekleme', { company: 'Microsoft', product: 'GitHub Copilot', change: 'adds Claude Opus 5.6 and Sonnet 5.6 as generally available models' }, true],
  ['Bedrock\'a ekleme', { company: 'AWS', product: 'Claude Opus 5.6; Claude Sonnet 5.6', change: 'adds Claude Opus 5.6 and Sonnet 5.6 to Bedrock and AWS' }, true],
  ['eski sürümün eklenmesi', { company: 'AWS', product: 'Amazon Bedrock', change: 'adds Claude Sonnet 5.5 and Haiku 5.5 in UK' }, false],
  ['modeli kullanan ayrı özellik', { company: 'Microsoft', product: 'GitHub Copilot', change: 'adds autonomous security review agent powered by Claude Opus 5.6' }, false],
  ['tek sözcüklük ek yenilik (karar modele kalır)', { company: 'Microsoft', product: 'GitHub Copilot', change: 'adds Claude Opus 5.6 voice' }, false],
  ['modeli kullanan yeni ürün', { company: 'Cursor', product: 'Composer', change: 'launches Composer with Claude Opus 5.6', changeType: 'new_product' }, false],
  ['aynı sürüm numaralı başka ürün', { company: 'Google', product: 'Looker 5.6', change: 'adds Looker 5.6 to platform' }, false],
  ['aynı şirketin güncellemesi', { company: 'Anthropic', product: 'Claude', change: 'adds Claude Opus 5.6 to API' }, false]
]) test('Platform kuralı: ' + ad, () => assert.equal(c.isPlatformAddition(fact({ changeType: 'update', ...p }), fact(OPUS)), want));
test('Platform eklemeleri model kaçırsa bile çıkış haberinde toplanır, platformlar metne ve deftere taşınır', () => {
  const x = load({ fetch: backend() }), n = (t, f, o = {}) => news({ title: t, link: 'https://x.example/' + encodeURIComponent(t), hintCompany: f.company, ...o }, f);
  const r = x.ctx.resolveEvents([n('AWS blog', { company: 'AWS', product: 'Amazon Bedrock', change: 'adds Claude Opus 5.6 and Sonnet 5.6', changeType: 'update' }, { summary: 'uzun '.repeat(300) }),
    n('Copilot', { company: 'Microsoft', product: 'GitHub Copilot', change: 'adds Claude Opus 5.6 and Sonnet 5.6', changeType: 'update' }), n('Introducing Claude', OPUS), n('Looker', { company: 'Google', product: 'Looker plugin', change: 'adds Looker plugin to ChatGPT', changeType: 'update' })]);
  assert.equal(r.events.length, 2); const e = r.events.find((v) => v.facts.company === 'Anthropic'); assert.ok(e);
  assert.deepEqual([...e.facts.alsoOn].sort(), ['Amazon Bedrock', 'GitHub Copilot']); assert.equal(x.ctx.publicFacts(e.facts).alsoOn.length, 2);
  assert.deepEqual(plain(x.ctx.platformMembers(e)).map((m) => m.facts.company).sort(), ['AWS', 'Microsoft']);
});
test('Platform haberleri sayıca çok olsa da birleşik haberin başında ürünü çıkaran şirket durur', () => {
  const aws = (s) => news({ title: 'AWS ' + s, source: s, sourceType: 'official', hintCompany: 'AWS', summary: 'uzun '.repeat(300) }, { company: 'AWS', product: 'Amazon Bedrock', change: 'adds Claude Opus 5.6 and Sonnet 5.6', changeType: 'update' });
  const one = news({ title: 'Claude Opus 5.6', source: 'TechCrunch', sourceType: 'press', hintCompany: null, summary: 'kısa' }, OPUS), x = load({ fetch: backend() });
  const r = x.ctx.resolveEvents([aws('AWS ML Blog'), aws("AWS What's New"), aws('AWS News Blog'), one]); assert.equal(r.events.length, 1); assert.equal(r.events[0].facts.company, 'Anthropic'); assert.equal(r.events[0].facts.alsoOn.length, 1);
});
test('Haberde anılan platform ekleri deftere de yazılır', () => {
  const feeds = { 'openai.com/news': [{ title: 'Alpha 1 LAUNCH', link: 'https://openai.example/alpha', description: 'Alpha 1 is available. '.repeat(20), pubDate: '2026-12-21T09:00:00Z' }, { title: 'Copilot EKLEME', link: 'https://openai.example/cop', description: 'Alpha 1 in Copilot. '.repeat(20), pubDate: '2026-12-21T09:00:00Z' }] };
  const x = load({ fetch: backend({ feeds, handlers: { news_analysis: (inp) => ({ items: inp.map((n) => ({ id: n.id, reason: 'r', ...(/LAUNCH/.test(n.title) ? fact({ product: 'Alpha 1', change: 'releases Alpha 1' }) : fact({ company: 'Microsoft', product: 'GitHub Copilot', change: 'adds Alpha 1', changeType: 'update' })) })) }) } }) });
  assert.equal(x.ctx.runDailyIntelligence().status, 'sent'); const L = plain(x.ctx.loadLedger()).filter((r) => r[0] === '2026-12-21').map((r) => r[1] + '|' + r[2]);
  assert.ok(L.includes('OpenAI|Alpha 1') && L.includes('Microsoft|GitHub Copilot'), L.join()); assert.equal((x.mail[0].body.match(/etki \d/g) || []).length, 1);
});
for (const [p, want] of [[{ company: 'Microsoft', product: 'GitHub Copilot', change: 'adds Claude Opus 5.6' }, 'GitHub Copilot'], [{ company: 'AWS', product: 'Claude Opus 5.6', change: 'adds Claude Opus 5.6 to Bedrock' }, 'Amazon Bedrock'], [{ company: 'Cursor', product: 'Claude Opus 5.6', change: 'adds Claude Opus 5.6' }, 'Cursor'], [{ company: 'Perplexity', product: 'Perplexity Max', change: 'adds Claude Opus 5.6' }, 'Perplexity Max']])
  test('Platform adı: ' + want, () => assert.equal(c.platformName(p, OPUS), want));
