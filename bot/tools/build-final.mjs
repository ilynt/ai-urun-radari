#!/usr/bin/env node
// src/*.gs modüllerinden Apps Script'e yapıştırılacak iki dosyayı üretir: dist/Kod.gs ve dist/KisiselTest.gs
// Kullanım: pnpm build
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
mkdirSync('dist', { recursive: true });
const files = readdirSync('src').filter((f) => f.endsWith('.gs')).sort();
const parts = files.map((f, i) => (i ? `\n\n/* ${'='.repeat(70)}\n   ${f.replace('.gs', '')}\n${'='.repeat(73)} */\n` : '') + readFileSync('src/' + f, 'utf8').trim());
const code = parts.join('\n') + '\n';
const test = `// AI Ürün Radarı v5 — elle çalıştırılacak kontrol ve test işlevleri.
// Hiçbiri abonelere mail göndermez; test mailleri yalnız Script Properties'teki TEST_EMAIL adresine gider.

/** 1) Ayarları denetler. Mail göndermez, hiçbir şey yazmaz. */
function radarTestKontrol() { return checkSystem(); }

/** 2) Örnek içerikle tasarım testi (model kullanmaz). */
function radarTestOrnekMail() { return sendTestEmailWithFakeData(); }

/** 3) Bugünün gerçek bültenini yalnız size gönderir (yaklaşık 2 dakika). */
function radarTestGercekMail() { return sendTestEmailWithLiveData(); }

/** 4) Her gün 18:00-19:00 arasında çalışan tetikleyiciyi kurar (varsa yeniler). */
function radarTetikleyiciKur() { return installDailyTrigger(); }

/** 5) Siteyi bağlarken: SITE_SECRET özelliğini oluşturur (varsa değiştirmez). */
function radarSiteAnahtari() { return setupSiteSecret(); }

/** 6) Abone tablosunu düzenler: boş durumlara EVET yazar, "Site Kayıtları" sekmesini biçimlendirir. Mail göndermez. */
function radarTabloDuzenle() { return tidySheetNow(); }
`;
// Aynı adın iki kez tanımlanması Apps Script'te sessizce öncekini ezer.
const names = [...(code + test).matchAll(/^(?:async )?(?:function|const|let|var) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
const dup = names.filter((n, i) => names.indexOf(n) !== i);
if (dup.length) { console.error('Yinelenen ad: ' + dup.join(', ')); process.exit(1); }
new vm.Script(code, { filename: 'Kod.gs' }); new vm.Script(test, { filename: 'KisiselTest.gs' });
if (/sk-[A-Za-z0-9_-]{20,}/.test(code) || /['"]1[\w-]{43}['"]/.test(code) || /[\w.+-]+@(?!example)[\w-]+\.\w{2,}/.test(code)) { console.error('Kodda anahtar, tablo kimliği veya kişisel adres var!'); process.exit(1); }
writeFileSync('dist/Kod.gs', code); writeFileSync('dist/KisiselTest.gs', test); copyFileSync('src/appsscript.json', 'dist/appsscript.json');
console.log(`dist/Kod.gs: ${code.split('\n').length} satır, ${Math.round(Buffer.byteLength(code) / 1024)} KB, ${names.length} tanım, ${files.length} modül`);
if (process.argv.includes('--test')) process.exit(spawnSync(process.execPath, ['--test', 'test/unit/v5/*.test.mjs'], { stdio: 'inherit', env: { ...process.env, RADAR_DIST: '1' } }).status);
