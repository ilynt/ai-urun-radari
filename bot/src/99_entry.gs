// Giriş noktaları: günlük tetikleyici ve bülten hazırlama hattı.

function runDailyIntelligence() {
  const result = withRunLock(function() {
    deleteTriggers('retryDailyIntelligence');
    const today = localDate(), day = localDay();
    if (day === 0 || day === 6) { Logger.log('Hafta sonu; gönderim yok.'); return {status: 'weekend'}; }
    try {
      let active = getMailListFromSheet();
      const pending = loadPending();
      if (pending && pending.corrupt && pending.date && pending.date !== today) clearPending();  // eski günün bozuk artığı bugünü engellemez
      else if (pending && pending.corrupt) {
        // Bozuk kaydın bugün kısmen gönderilip gönderilmediği bilinemez; çift mail riskine girilmez.
        props().setProperty(CONFIG.LAST_DATE_KEY, today);
        clearPending();
        notifyOwner('Bekleyen gönderim bozuktu', 'Kayıt temizlendi ve bugünkü gönderim atlandı. Yarın normal çalışır.');
        return {status: 'pending_reset'};
      }
      if (pending && !pending.corrupt && pending.data.date === today) return deliverPending(active);
      // Önceki günden yarım kalan bülten bayattır: gönderilenler hatırlanır, bugünün bülteni hazırlanır.
      if (pending && !pending.corrupt) { if (pendingWasSent(pending.manifest)) finishPending(pending.data); else clearPending(); }
      if (props().getProperty(CONFIG.LAST_DATE_KEY) === today) return {status: 'already_sent'};
      tidySubscribers();
      if (!active.length) { notifyOwner('Aktif alıcı yok', 'Tabloda "Aktif" sütunu EVET olan geçerli adres bulunamadı.'); return {status: 'no_recipients'}; }
      checkQuota(active.length);
      const r = prepareDailyReport();
      // Haber yoksa abonelere boş mail gitmez.
      if (!r.items.length) {
        rememberSeenHashes(r.rememberHashes);
        props().setProperty(CONFIG.LAST_DATE_KEY, today);
        trackFeedHealth(LAST_FETCH_STATS);
        notifyOwner('Bugün bülten gönderilmedi', 'Eşiği geçen yeni bir gelişme bulunamadı. ' + JSON.stringify(r.diagnostics));
        return {status: 'no_news', diagnostics: r.diagnostics};
      }
      active = getMailListFromSheet();  // hazırlık dakikalar sürer; bu arada listeden çıkana gönderilmez
      const archived = archiveIssue(issueData(r.report, r.items, r.diagnostics)), notice = pendingNotice();
      savePending({date: today, notice: notice ? notice.id : '', message: renderEmail(r.report, r.items, archived), recipients: active.map(function(to) { return hash(to); }), hashes: r.rememberHashes, ledger: r.ledger});
      const sent = deliverPending(active);
      trackFeedHealth(LAST_FETCH_STATS);  // gönderimden sonra: uyarı maili abonelerin kotasını yemesin
      if (siteReady() && !archived) notifyOwner('Bülten siteye eklenemedi', 'Bugünkü bülten gönderildi ama arşiv sekmesine yazılamadı; sitede görünmeyecek.');
      sent.diagnostics = r.diagnostics;
      return sent;
    } catch (e) {
      Logger.log('AI Radarı hata: ' + e.message);
      const retry = scheduleRetry();
      if (!retry) notifyOwner('Bülten gönderilemedi', 'Hata: ' + e.message + '\nYeniden denemeler de sonuç vermedi; bugünkü bülten gitmedi veya yarım kaldı.');
      throw e;
    }
  });
  // Elle yapılan bir test tam gönderim saatinde kilidi tutuyorsa bülten kaybolmasın.
  if (result.status === 'locked' && !scheduleRetry()) notifyOwner('Bülten atlandı', 'Başka bir çalışma sürdüğü için bugünkü bülten hazırlanamadı.');
  return result;
}

/** Bülteni hazırlar; hiçbir şey göndermez ve kaydetmez. */
function prepareDailyReport() {
  const candidates = dedupeNews(fetchNews());
  const analyzed = analyzeNews(enrichThin(candidates));
  const changes = analyzed.filter(function(n) { return n.facts.category === 'product_change'; });
  // Eşiğin çok altındakiler eşleme ve yazım maliyeti yaratmasın.
  const strong = changes.filter(function(n) { return scoreFacts(n.facts, 5) >= CONFIG.SCORE_MIN && n.facts.confidence >= CONFIG.CONFIDENCE_MIN; });
  const resolved = resolveEvents(strong), selected = enrichEvidence(selectEvents(resolved.events)), items = writeTurkish(selected);
  if (selected.length && !items.length) throw new Error('Seçilen haberlerin hiçbiri yazım denetimini geçemedi.');
  const report = generateReport(items);
  // Yer bulamayan ya da yazılamayan güçlü haberler hatırlanmaz; ertesi gün yeniden aday olur.
  const waiting = Object.create(null), chosen = Object.create(null);
  items.forEach(function(n) { n._hashes.forEach(function(h) { chosen[h] = true; }); });
  resolved.events.forEach(function(n) { if (eventScore(n) >= CONFIG.SCORE_MIN) n._hashes.forEach(function(h) { if (!chosen[h]) waiting[h] = true; }); });
  const remember = [];
  analyzed.forEach(function(n) { n._hashes.forEach(function(h) { if (!waiting[h]) remember.push(h); }); });
  const diagnostics = {kaynak: LAST_FETCH_STATS.ok + '/' + LAST_FETCH_STATS.total, basarisizKaynak: LAST_FETCH_STATS.failed, aday: candidates.length, degerlendirilen: analyzed.length,
    urunHaberi: changes.length, olay: resolved.events.length, oncedenGonderilen: resolved.repeats.length, secilen: selected.length, yayimlanan: items.length, token: RUN_USAGE};
  Logger.log(JSON.stringify(diagnostics));
  return {report: report, items: items, rememberHashes: Array.from(new Set(remember)), diagnostics: diagnostics,
    // Haberin içinde anılan platform eklemeleri de deftere yazılır; ertesi gün ayrı haber olarak dönmesin.
    ledger: items.reduce(function(a, n) { return a.concat([n], platformMembers(n)); }, []).map(function(n) { return [localDate(), n.facts.company, n.facts.product.slice(0, 80), n.facts.change.slice(0, 140), n.facts.access]; }),
    trace: {candidates: candidates, analyzed: analyzed, resolved: resolved, selected: selected}};
}
