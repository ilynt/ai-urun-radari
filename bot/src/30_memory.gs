// Bellek: görülmüş haberler (başlık/URL özeti, 14 gün) ve Olay Defteri (gönderilen gelişmeler, 45 gün).

function hash(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(s), Utilities.Charset.UTF_8)
    .map(function(b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function normalizeText(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/\u0307/g, '').replace(/\s+/g, ' ').trim(); }  // İ → i
function newsHashes(n) {
  const u = canonicalUrl(n.link);
  return [hash('t:' + normalizeText(n.title))].concat(u ? [hash('u:' + u)] : []);
}

/** Daha önce değerlendirilen ve bu turda tekrar eden kayıtları eler; kaynakları dönüşümlü sıralar. */
function dedupeNews(items) {
  const seen = loadSeenHashes(), local = Object.create(null), kept = [];
  // Aynı başlık birden çok kaynakta varsa resmî olan kalsın.
  items.slice().sort(function(a, b) { return SOURCE_RANK[b.sourceType] - SOURCE_RANK[a.sourceType] || b.pubDate - a.pubDate; }).forEach(function(n) {
    const keys = newsHashes(n), legacy = hash(n.title + '|' + n.link);
    if (seen[legacy] || keys.some(function(k) { return seen[k] || local[k]; })) return;
    keys.forEach(function(k) { local[k] = true; });
    kept.push(Object.assign({}, n, {_hashes: keys}));
  });
  const groups = Object.create(null), result = [];
  kept.forEach(function(n) { (groups[n.source] || (groups[n.source] = [])).push(n); });
  const names = Object.keys(groups);
  while (result.length < kept.length) names.forEach(function(s) { if (groups[s].length) result.push(groups[s].shift()); });
  return result;
}

function seenKeys() { return Array.from({length: 16}, function(_, i) { return CONFIG.SEEN_PREFIX + i.toString(16); }); }
function loadSeenHashes() {
  const all = props().getProperties(), fresh = Object.create(null), cutoff = Date.now() - CONFIG.CACHE_TTL_DAYS * 86400000;
  [CONFIG.LEGACY_CACHE_KEY].concat(seenKeys()).forEach(function(key) {
    if (!all[key]) return;
    let data;
    // Bozuk bir parça tüm sistemi durdurmamalı; o parça sıfırlanır.
    try { data = JSON.parse(all[key]); } catch (e) { Logger.log('Bellek parçası bozuk, atlandı: ' + key); return; }
    Object.keys(data || {}).forEach(function(k) { if (/^[a-f0-9]{32}$/.test(k) && Number(data[k]) > cutoff) fresh[k] = Number(data[k]); });
  });
  return fresh;
}
function rememberSeenHashes(hashes) {
  const store = loadSeenHashes(), now = Date.now(), shards = {}, updates = {};
  hashes.forEach(function(k) { if (/^[a-f0-9]{32}$/.test(k)) store[k] = now; });
  Object.keys(store).sort(function(a, b) { return store[b] - store[a]; }).forEach(function(k) {
    const s = shards[k[0]] || (shards[k[0]] = {});
    if (Object.keys(s).length < CONFIG.SEEN_SHARD_LIMIT) s[k] = store[k];
  });
  seenKeys().forEach(function(key) { updates[key] = JSON.stringify(shards[key.slice(-1)] || {}); });
  props().setProperties(updates, false);
  props().deleteProperty(CONFIG.LEGACY_CACHE_KEY);
}

// ---- Olay Defteri: [gün, şirket, ürün, değişiklik] satırları; parçalı saklanır, manifest en son yazılır ----
function loadLedger() {
  // Okuma servisi hatası yukarı fırlatılır; yalnız içerik bozuksa başlangıç verisine dönülür (geçici arıza defteri silmesin).
  const raw = props().getProperty(CONFIG.LEDGER_KEY), all = raw ? props().getProperties() : null;
  const cutoff = localDate(new Date(Date.now() - CONFIG.LEDGER_DAYS * 86400000));
  let rows = null;
  try {
    if (raw) rows = JSON.parse(readChunks(JSON.parse(raw), all));
  } catch (e) { Logger.log('Olay Defteri okunamadı, başlangıç verisi kullanılıyor: ' + e.message); }
  if (!Array.isArray(rows)) rows = typeof LEDGER_SEED === 'undefined' ? [] : LEDGER_SEED;
  return rows.filter(function(r) { return Array.isArray(r) && r[0] >= cutoff; });
}
function appendLedger(entries) {
  const seen = Object.create(null);
  const rows = loadLedger().concat(entries).filter(function(r) { const k = r.join('|'); if (seen[k]) return false; seen[k] = true; return true; }).sort(function(a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).slice(-CONFIG.LEDGER_MAX);
  // Yazım sırasında defterin iki kopyası birlikte durur; toplam 500 KB sınırına yer kalsın diye en eskiler düşer.
  while (rows.length > 1 && Utilities.newBlob(JSON.stringify(rows)).getBytes().length > CONFIG.LEDGER_MAX_BYTES) rows.splice(0, 20);
  const manifest = writeChunks(CONFIG.LEDGER_KEY + '_', JSON.stringify(rows));
  props().setProperty(CONFIG.LEDGER_KEY, JSON.stringify(manifest));
  // Önceki sürümün ve yarıda kesilmiş yazımların artıkları temizlenir.
  Object.keys(props().getProperties()).forEach(function(k) { if (k.indexOf(CONFIG.LEDGER_KEY + '_') === 0 && k.indexOf(manifest.prefix) !== 0) props().deleteProperty(k); });
}

// ---- Büyük metni 9 KB sınırına uygun parçalarla saklama ----
function splitUtf8(value, maxBytes) {
  const chunks = []; let part = '', size = 0;
  for (const ch of value) {
    const cp = ch.codePointAt(0), n = cp <= 127 ? 1 : cp <= 2047 ? 2 : cp <= 65535 ? 3 : 4;
    if (part && size + n > maxBytes) { chunks.push(part); part = ''; size = 0; }
    part += ch; size += n;
  }
  if (part) chunks.push(part);
  return chunks;
}
function writeChunks(prefix, text) {
  const id = Utilities.getUuid().replace(/-/g, ''), values = {}, chunks = splitUtf8(text, 7500);
  chunks.forEach(function(c, i) { values[prefix + id + '_' + i] = c; });
  props().setProperties(values, false);
  return {id: id, prefix: prefix + id + '_', count: chunks.length, digest: hash(text)};
}
function readChunks(m, stored) {
  if (!m || typeof m.prefix !== 'string' || !Number.isInteger(m.count) || m.count < 1 || m.count > 60) throw new Error('kayıt bilgisi bozuk');
  const all = stored || props().getProperties(); let text = '';
  for (let i = 0; i < m.count; i++) {
    if (all[m.prefix + i] === undefined) throw new Error('kayıt parçası eksik');
    text += all[m.prefix + i];
  }
  if (hash(text) !== m.digest) throw new Error('kayıt sağlaması uyuşmuyor');
  return text;
}
