// Toplama: paralel indirme, RSS/Atom ayrıştırma, tazelik süzgeci, güvenli/kanonik URL.

function fetchNews() {
  const sources = allSources(), out = [], stats = {total: sources.length, ok: 0, failed: []};
  const cutoff = Date.now() - CONFIG.HOURS_LOOKBACK * 3600000, horizon = Date.now() + 3600000;
  for (let offset = 0; offset < sources.length; offset += 10) {
    assertTime(150000);
    const batch = sources.slice(offset, offset + 10);
    let responses;
    try { responses = UrlFetchApp.fetchAll(batch.map(function(s) { return rssRequest(s.url); })); }
    catch (e) { responses = batch.map(function() { return null; }); }  // tek bozuk adres tüm grubu düşürür; aşağıda tek tek denenir
    batch.forEach(function(s, i) {
      try {
        if (!responses[i]) assertTime(150000);
        const resp = responses[i] || UrlFetchApp.fetch(s.url, rssOptions());
        if (resp.getResponseCode() !== 200) throw new Error('HTTP ' + resp.getResponseCode());
        const items = parseRssXml(resp.getContentText(), cutoff);
        if (!items.total && s.type !== 'aggregator') throw new Error('kayıt yok');
        stats.ok++;
        // Önce tazelik, sonra sınır: Google News alaka sırasıyla döner, ilk kayıtlar eski olabilir.
        let fresh = items.filter(function(n) { return n.title && n.link && n.pubDate && n.pubDate.getTime() >= cutoff && n.pubDate.getTime() <= horizon; });
        if (s.aiOnly) fresh = fresh.filter(isAiRelated);
        if (s.type !== 'aggregator') fresh.sort(function(a, b) { return b.pubDate - a.pubDate; });
        fresh.slice(0, s.type === 'aggregator' ? CONFIG.PER_QUERY_LIMIT : CONFIG.PER_FEED_LIMIT).forEach(function(n) {
          out.push(Object.assign(n, {source: s.name, sourceType: s.type, hintCompany: s.company || null}, s.type === 'aggregator' ? splitPublisher(n) : {}));
        });
      } catch (e) { stats.failed.push(s.name); Logger.log('Kaynak alınamadı: ' + s.name + ' (' + e.message + ')'); }
    });
  }
  LAST_FETCH_STATS = stats;
  if (stats.ok < Math.ceil(stats.total * CONFIG.MIN_FEED_SUCCESS_RATIO))
    throw new Error('Kaynak kapsamı yetersiz: ' + stats.ok + '/' + stats.total + '. Bülten gönderilmedi.');
  Logger.log('Kaynak: ' + stats.ok + '/' + stats.total + '; taze haber: ' + out.length);
  return out;
}
/** Google News başlığı "Haber başlığı - Yayıncı" biçimindedir. */
function splitPublisher(n) {
  const m = String(n.title).match(/^(.{12,}) - ([^-]{2,60})$/);
  return m ? {title: m[1].trim(), publisher: m[2].trim(), summary: ''} : {publisher: '', summary: ''};
}
// Varsayılan zaman aşımı 6 dakikadır (tüm çalışma süresi kadar); takılan tek site bülteni durdurmasın.
// fetch() seçenekleri 'url' alanı içermemeli; fetchAll() istekleri içermeli.
function rssOptions() { return {muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 20, headers: {'User-Agent': 'AI-Urun-Radari/5.0'}}; }
function rssRequest(url) { return Object.assign({url: url}, rssOptions()); }
/** since verilirse eski kayıtlar metin temizliğine girmeden atlanır (bazı kaynaklarda 1000+ kayıt var). items.total = belgedeki kayıt sayısı. */
function parseRssXml(xml, since) {
  const pick = function(nodes, dateOf, build) {
    const out = [];
    nodes.forEach(function(x) { const d = dateOf(x); if (since && (!d || d.getTime() < since)) return; const n = build(x); n.pubDate = d; out.push(n); });
    out.total = nodes.length; return out;
  };
  // Bazı kaynaklar belge başına boşluk/BOM koyar; XML ayrıştırıcı bunu reddeder.
  const root = XmlService.parse(String(xml).replace(/^[\uFEFF\s]+/, '')).getRootElement();
  const channel = root.getChild('channel');
  if (channel) {
    const dc = XmlService.getNamespace('http://purl.org/dc/elements/1.1/');
    const content = XmlService.getNamespace('http://purl.org/rss/1.0/modules/content/');
    return pick(channel.getChildren('item'), function(it) { return parseDate(it.getChildText('pubDate')) || parseDate(it.getChildText('date', dc)); }, function(it) {
      return {title: stripHtml(it.getChildText('title'), 300), link: safeHttpUrl(it.getChildText('link')),
        summary: rssEvidence(it.getChildText('description'), it.getChildText('encoded', content))};
    });
  }
  if (root.getName() !== 'feed') throw new Error('desteklenmeyen RSS/Atom belgesi');
  const ns = XmlService.getNamespace('http://www.w3.org/2005/Atom');
  return pick(root.getChildren('entry', ns), function(e) { return parseDate(e.getChildText('published', ns)) || parseDate(e.getChildText('updated', ns)); }, function(e) {
    const link = e.getChildren('link', ns).find(function(l) {
      const rel = l.getAttribute('rel');
      return (!rel || rel.getValue() === 'alternate') && l.getAttribute('href');
    });
    const text = function(name) { const c = e.getChild(name, ns); return c ? c.getValue() : ''; };  // xhtml içerik alt öğelerdedir
    return {title: stripHtml(text('title'), 300), link: safeHttpUrl(link ? link.getAttribute('href').getValue() : ''),
      summary: rssEvidence(text('summary'), text('content'))};
  });
}
function rssEvidence(description, content) {
  const short = stripHtml(description, 2400), full = stripHtml(content, 2400);
  if (!full || short.indexOf(full) >= 0) return short;
  if (full.indexOf(short) >= 0) return full;
  return (short + ' ' + full).slice(0, 2400);
}
function stripHtml(s, maxLength) {
  // Önce varlıklar çözülür (kaynakların çoğu HTML'i kaçışlı gönderir), sonra etiketler temizlenir. &amp; en son çözülür.
  const entities = function(t) {
    return t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&rsquo;|&lsquo;/g, "'")
      .replace(/&nbsp;/g, ' ').replace(/&mdash;|&ndash;/g, '-').replace(/&hellip;/g, '...')
      .replace(/&#(x[\da-f]+|\d+);/gi, function(m, n) {
        const v = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n);
        return v > 0 && v <= 0x10ffff && !(v >= 0xd800 && v <= 0xdfff) ? String.fromCodePoint(v) : '';
      }).replace(/&amp;/g, '&');
  };
  const tags = function(t) {
    return t.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?[a-z!][^>]*>/gi, ' ');
  };
  return tags(entities(tags(entities(String(s || ''))))).replace(/\s+/g, ' ').trim().slice(0, maxLength || 600);
}
function parseDate(s) { const d = s ? new Date(s) : null; return d && isFinite(d.getTime()) ? d : null; }
function safeHttpUrl(s) {
  const value = String(s || '').trim();
  return /^https?:\/\/[a-z0-9][a-z0-9.-]*(?::\d+)?(?:[/?#][^\s<>"'\\]*)?$/i.test(value) ? value : '';
}
function canonicalUrl(s) {
  const value = safeHttpUrl(s);
  if (!value) return '';
  const plain = value.split('#')[0], q = plain.indexOf('?'), base = q < 0 ? plain : plain.slice(0, q);
  const query = (q < 0 ? '' : plain.slice(q + 1)).split('&').filter(function(p) {
    return p && !/^(utm_[^=]*|gclid|fbclid|mc_cid|mc_eid|oc)=/i.test(p);
  }).sort().join('&');
  return base.replace(/^(https?:\/\/)([^/]+)/i, function(m, p, h) { return 'https://' + h.toLowerCase().replace(/^www\./, ''); })
    .replace(/\/$/, '') + (query ? '?' + query : '');
}
