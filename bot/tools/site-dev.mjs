#!/usr/bin/env node
// Bot + site uçtan uca yerel deneme: Kod.gs'nin web uygulamasını (doPost) taklit ortamda HTTP'den sunar ve siteyi ona bağlı başlatır.
// Gerçek tabloya, aboneye ya da modele dokunmaz. Kullanım: node tools/site-dev.mjs [site klasörü] [dev|start]
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { loadGas } from '../test/gas-shim/index.mjs';
const site = process.argv[2] || '../web', mode = process.argv[3] || 'dev', PORT = 4310, API = 4311, secret = randomUUID() + randomUUID();
const SHEET = 'ornek-tablo-kimligi-0000000000000000000000000', book = { 'Form Yanıtları 1': [['Zaman', 'E-posta', 'Ad', 'İlgi', 'Nereden', 'Not', 'Aktif'], ['', 'okur@example.com', 'Okur', '', '', '', 'EVET']] };
const src = existsSync('dist/Kod.gs') && !process.env.RADAR_SRC ? ['dist/Kod.gs'] : readdirSync('src').filter((f) => f.endsWith('.gs')).sort().map((f) => 'src/' + f);
const gas = loadGas(src, { properties: { MAIL_LIST_SHEET_ID: SHEET, SITE_URL: 'https://radar.example.com', SITE_SECRET: secret, CONTACT_EMAIL: 'iletisim@example.com' }, sheets: { [SHEET]: book }, fetch: (r) => { if (r.url.endsWith('/api/yenile')) setTimeout(() => fetch(`http://localhost:${PORT}/api/yenile`, { method: 'POST', headers: { Authorization: r.headers.Authorization, 'Content-Type': 'application/json' }, body: r.payload }).then((x) => console.log('yenile:', x.status), (e) => console.log('yenile:', e.message)), 50); return { status: 200, body: '{}' }; }, now: () => Date.now() });
// Kayıtlı gerçek günlerden arşiv
for (const [dir, date] of [['v5-17', '2026-12-17'], ['v5-18', '2026-12-18'], ['v5-21', '2026-12-21'], ['v6-22', '2026-12-22']]) {
  const f = `data/replay/${dir}/trace.json`; if (!existsSync(f)) continue;
  const t = JSON.parse(readFileSync(f, 'utf8')), x = gas.ctx.issueData(t.report, t.items, t.diagnostics); x.date = date; x.counts.sources = x.counts.sourcesOk = 39; gas.ctx.archiveIssue(x);
}
const results = new Map();
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/tablo') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ rows: book['Form Yanıtları 1'], site: book['Site Kayıtları'] || [], mail: gas.mail.length, arsiv: (book['Bültenler'] || []).map((r) => r[0]) })); }
  // Akşamki gönderimi taklit eder: arşive yeni gün yazar, bot siteye kendisi haber verir.
  if (u.pathname === '/yeni-bulten') { const x = JSON.parse(book['Bültenler'].at(-1)[2]); x.date = u.searchParams.get('tarih'); x.subject = 'Otomatik yenileme denemesi'; return res.end(String(gas.ctx.archiveIssue(x))); }
  if (u.pathname === '/cik-kodu') return res.end(gas.ctx.leaveToken(u.searchParams.get('e')));
  // Apps Script gibi: POST yanıtı 302 ile ayrı bir adresten okunur.
  if (u.pathname === '/sonuc') { res.setHeader('Content-Type', 'application/json'); return res.end(results.get(u.searchParams.get('id')) || '{}'); }
  let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { const id = randomUUID(); results.set(id, gas.ctx.doPost({ postData: { contents: b } }).getContent()); res.writeHead(302, { Location: `http://localhost:${API}/sonuc?id=${id}` }).end(); });
}).listen(API, () => {
  const env = { ...process.env, RADAR_API_URL: `http://localhost:${API}/exec`, RADAR_SECRET: secret, PORT: String(PORT) }, next = 'node_modules/next/dist/bin/next';
  const run = (args) => spawn(process.execPath, [next, ...args], { cwd: site, env, stdio: 'inherit' });
  if (mode === 'start') run(['build']).on('exit', (c) => (c ? process.exit(c) : run(['start', '-p', String(PORT)]))); else run(['dev', '-p', String(PORT)]);
});
