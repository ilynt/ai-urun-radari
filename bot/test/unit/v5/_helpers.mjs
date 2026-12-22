// v5 (src/*.gs) testleri için ortak yardımcılar; ağ ve gerçek model kullanılmaz.
import { readdirSync } from 'node:fs';
import { loadGas, openAIResponse, rssXml, atomXml, plain } from '../../gas-shim/index.mjs';
export { loadGas, openAIResponse, rssXml, atomXml, plain };
// RADAR_DIST=1 → aynı testler teslim edilen tek dosyaya karşı koşar.
export const SRC = process.env.RADAR_DIST ? ['dist/Kod.gs', 'dist/KisiselTest.gs'] : readdirSync('src').filter((f) => f.endsWith('.gs')).sort().map((f) => 'src/' + f);
export const MONDAY = '2026-12-21T15:00:00Z', SATURDAY = '2026-12-19T15:00:00Z';
export const SHEET = 'ornek-tablo-kimligi-0000000000000000000000000';
export const rows = (emails, active = 'EVET') => [['Zaman', 'E-posta', 'İsim', 'İlgi', 'Nereden', 'Not', 'Aktif'], ...emails.map((e) => ['', e, '', '', '', '', active])];
export const load = (o = {}) => loadGas(SRC, { now: MONDAY, sheets: { [SHEET]: { 'Form Yanıtları 1': rows(o.to || ['a@example.com', 'b@example.com']) } }, ...o,
  properties: { OPENAI_KEY: 'test', MAIL_LIST_SHEET_ID: SHEET, CONTACT_EMAIL: 'iletisim@example.com', TEST_EMAIL: 'test@example.com', ...(o.properties || {}) } });
export const fact = (o = {}) => ({ category: 'product_change', company: 'OpenAI', product: 'Demo 1', change: 'releases Demo 1', changeType: 'new_product', access: 'ga', topic: 'model', novelty: 'major', audience: 'broad_developers', confidence: 92, ...o });
export const news = (o = {}, f = {}) => ({ title: 'OpenAI releases Demo 1', link: 'https://openai.example/demo', source: 'OpenAI', sourceType: 'official', hintCompany: 'OpenAI', summary: 'Demo 1 is generally available today for 40% less. '.repeat(8), pubDate: new Date('2026-12-21T10:00:00Z'), related: [], _hashes: [], score: 70, facts: fact(f), text: { title: 'OpenAI, Demo 1 modelini yayımladı', summary: 'Model bugünden itibaren kullanılabiliyor.', why: '' }, ...o });
/** İş adına göre model taklidi. handlers: {news_analysis, event_match, turkish_editor, fact_check, daily_report}; her biri (input, req) alır. */
export function backend({ feeds = {}, handlers = {}, fail } = {}) {
  const def = {
    news_analysis: (inp) => ({ items: inp.map((n) => ({ id: n.id, reason: 'r', ...(/LAUNCH/.test(n.title) ? fact({ company: n.hintCompany || 'Örnek AI', product: n.title.replace(/ ?LAUNCH/, ''), change: 'releases ' + n.title }) : fact({ category: 'other', company: '', product: '', change: '', changeType: 'none', access: 'unknown', novelty: 'trivial', audience: 'niche' })) })) }),
    event_match: (inp) => ({ items: inp.candidates.map((c) => ({ id: c.id, sameAs: c.id, sentRef: -1 })) }),
    turkish_editor: (inp) => ({ items: inp.map((x) => ({ id: x.id, title: `${x.facts.company}, ${x.facts.product} modelini yayımladı`, summary: `${x.facts.product} geliştiricilere bugün sunuldu ve belgelerdeki örneklerle denenebiliyor.`, why: '' })) }),
    fact_check: (inp) => ({ items: inp.map((x) => ({ id: x.id, problems: [] })) }),
    daily_report: () => ({ subject: 'Örnek modeller yayımlandı', summary: 'OpenAI yeni modelini yayımladı ve belgelerini güncelledi.', summaryItemIds: [0], trends: [], tip: '', tipItemIds: [] })
  };
  const calls = [];
  const h = (req) => {
    if (fail) { const f = fail(req); if (f) return f; }
    if (req.url.includes('api.openai.com')) { const p = JSON.parse(req.payload), name = p.response_format.json_schema.name, input = JSON.parse(p.messages[1].content); calls.push({ name, model: p.model, input, payload: p }); const x = (handlers[name] || def[name])(input, p); return x && x.status ? x : openAIResponse(x); }
    for (const k of Object.keys(feeds)) if (req.url.includes(k)) return { body: typeof feeds[k] === 'string' ? feeds[k] : rssXml(feeds[k]) };
    return req.url.includes('news.google.com') ? { body: rssXml([]) } : { body: rssXml([{ title: 'Eski yazı', link: 'https://x.example/' + encodeURIComponent(req.url), pubDate: '2026-01-01T00:00:00Z' }]) };
  };
  h.calls = calls; return h;
}
export const launchFeeds = { 'openai.com/news': [{ title: 'Alpha 1 LAUNCH', link: 'https://openai.example/alpha', description: 'Alpha 1 is available. '.repeat(20), pubDate: '2026-12-21T09:00:00Z' }, { title: 'Şirket pikniği', link: 'https://openai.example/piknik', pubDate: '2026-12-21T08:00:00Z' }] };
