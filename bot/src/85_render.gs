// Mail görünümü: tablo tabanlı, mobil öncelikli HTML ve düz metin sürümü.

const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SECTIONS = [['model', 'Modeller'], ['agent', 'AI ajanları'], ['developer', 'Geliştirici araçları'], ['app', 'Uygulamalar'],
  ['infrastructure', 'Altyapı'], ['device', 'Cihazlar'], ['pricing', 'Fiyat ve sınırlar'], ['other', 'Diğer gelişmeler']];
const ACCESS_BADGES = {ga: ['Kullanıma açık', '#e7f6ec', '#17643a'], preview: ['Önizleme', '#fdf3dc', '#7a5200'],
  waitlist: ['Sınırlı erişim', '#fdeceb', '#96281b'], future: ['Yakında', '#eceafd', '#4334a5']};

function escapeHtml(s) {
  return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/** Sunucu yerel ayarından bağımsız Türkçe büyük harf (i → İ, ı → I). */
function trUpper(s) { return String(s).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase(); }
function trDate(d, withYear) {
  const p = localDate(d).split('-').map(Number);
  return p[2] + ' ' + TR_MONTHS[p[1] - 1] + (withYear ? ' ' + p[0] : '');
}
function sourceLabel(n) {
  const extra = countPublishers(n);
  return (n.publisher || n.source) + (extra ? ' +' + extra + ' kaynak' : '');
}
/** Konulara göre bölümler; bölümler içindeki en önemli habere göre sıralanır. */
function groupByTopic(all) {
  const items = all.filter(function(n) { return !n.brief; }), brief = all.filter(function(n) { return n.brief; });
  const known = SECTIONS.map(function(s) { return s[0]; });
  return SECTIONS.map(function(s) { return {title: s[1], items: items.filter(function(n) { return (known.indexOf(n.facts.topic) >= 0 ? n.facts.topic : 'other') === s[0]; })}; })
    .filter(function(g) { return g.items.length; }).sort(function(a, b) { return b.items[0].score - a.items[0].score; })
    .concat(brief.length ? [{title: 'Kısa kısa', items: brief, brief: true}] : []);
}
function readingMinutes(report, items) {
  const text = [report.summary, report.tip].concat(report.trends, items.map(function(n) { return n.text.title + ' ' + n.text.summary + ' ' + n.text.why; })).join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / 190));
}
/** archived: bülten sitede yayımlandıysa başlığa web bağlantısı konur. */
function renderEmail(report, items, archived) {
  const now = new Date(), contact = contactEmail();
  const d = {report: report, items: items, lead: items[0] || null, groups: groupByTopic(items.slice(1)), contact: contact,
    date: trDate(now, true) + ' ' + TR_DAYS[localDay(now)], minutes: readingMinutes(report, items),
    companies: Array.from(new Set(items.map(function(n) { return n.facts.company; }))).length,
    sources: LAST_FETCH_STATS || {ok: 0, total: 0}, notice: pendingNotice(), web: archived && siteUrl() ? siteUrl() + '/bulten/' + localDate(now) : '', leave: archived && siteReady() ? SITE.LEAVE_MARK : ''};
  const message = {subject: '🧠 ' + (report.subject || 'Bugün sakin: yeni ürün haberi yok') + ' · ' + trDate(now), body: buildPlainText(d), htmlBody: buildHtmlEmail(d), name: CONFIG.EMAIL_NAME};
  if (contact) message.replyTo = contact;
  // Gmail 102 KB üstünü kırpar: sığmazsa en düşük puanlı haber çıkarılıp yeniden kurulur.
  if (items.length > 1 && Utilities.newBlob(message.htmlBody).getBytes().length > 98000) return renderEmail(report, items.slice(0, -1), archived);
  return message;
}
function badge(access) {
  const b = ACCESS_BADGES[access];
  return b ? '<span style="display:inline-block;background:' + b[1] + ';color:' + b[2] + ';font-size:12px;line-height:18px;font-weight:600;padding:1px 8px;border-radius:9px;white-space:nowrap;">' + b[0] + '</span>' : '';
}
function itemHtml(n, lead) {
  const f = n.facts, t = n.text, link = escapeHtml(n.link);
  return '<div style="font-size:13px;line-height:20px;color:#5b6778;">' +
      '<strong style="color:#1d2939;">' + escapeHtml(f.company) + '</strong>' + (badge(f.access) ? ' &nbsp;' + badge(f.access) : '') + '</div>' +
    '<div style="margin-top:' + (lead ? '8px' : '4px') + ';font-size:' + (lead ? '23px;line-height:30px' : '17px;line-height:24px') + ';font-weight:700;">' +
      '<a href="' + link + '" style="color:#101828;text-decoration:none;">' + escapeHtml(t.title) + '</a></div>' +
    (t.summary ? '<div style="margin-top:6px;font-size:' + (lead ? '16px;line-height:25px' : '15px;line-height:23px') + ';color:#344054;">' + escapeHtml(t.summary) + '</div>' : '') +
    (t.why ? '<div style="margin-top:8px;font-size:15px;line-height:23px;color:#344054;"><strong style="color:#101828;">Neden önemli:</strong> ' + escapeHtml(t.why) + '</div>' : '') +
    '<div style="margin-top:10px;font-size:13px;line-height:20px;color:#5b6778;">' +
      '<a href="' + link + '" style="color:#1550c0;text-decoration:underline;font-weight:600;">Kaynağı oku</a> &nbsp;' + escapeHtml(sourceLabel(n)) + ' &nbsp;·&nbsp; Etki ' + n.score + '/100</div>';
}
function row(inner, style) { return '<tr><td style="padding:' + (style || '0 28px') + ';font-family:' + FONT + ';" class="px">' + inner + '</td></tr>'; }
function noticeHtml(n) {
  const p = function(inner, top) { return '<div style="margin-top:' + top + 'px;font-size:15px;line-height:24px;color:#1d2939;">' + inner + '</div>'; };
  const points = n.points.concat(siteUrl() ? [n.archivePoint] : []);
  return '<tr><td class="px" style="padding:22px 28px 24px;background:#eaf2ff;font-family:' + FONT + ';">' +
    '<div style="font-size:19px;line-height:26px;font-weight:800;color:#0b3a8f;">' + escapeHtml(n.title) + '</div>' + p(escapeHtml(n.intro), 8) +
    '<ul style="margin:8px 0 0;padding:0 0 0 20px;font-size:15px;line-height:24px;color:#1d2939;">' + points.map(function(x) { return '<li style="margin-top:4px;">' + escapeHtml(x) + '</li>'; }).join('') + '</ul>' +
    p(escapeHtml(n.feedback), 12) + p(escapeHtml(n.share) + '<a href="' + escapeHtml(signupUrl()) + '" style="color:#1550c0;font-weight:600;">' + escapeHtml(n.shareLink) + '</a>. ' + escapeHtml(n.sign), 12) + '</td></tr>';
}
function buildHtmlEmail(d) {
  const r = d.report, year = new Date().getFullYear();
  let h = '';
  // Başlık
  h += '<tr><td class="px" style="background:#0b1120;border-radius:12px 12px 0 0;padding:22px 28px 20px;font-family:' + FONT + ';">' +
    '<div style="font-size:20px;line-height:26px;font-weight:800;color:#ffffff;">AI Ürün Radarı</div>' +
    '<div style="margin-top:2px;font-size:14px;line-height:20px;color:#b6c2d6;">' + escapeHtml(d.date) + (d.items.length ? ' · ' + d.items.length + ' gelişme, ' + d.minutes + ' dk okuma' : '') +
    (d.web ? ' · <a href="' + escapeHtml(d.web) + '" style="color:#fbbf24;text-decoration:underline;">Sitede oku</a>' : '') + '</div></td></tr>';
  if (d.notice) h += noticeHtml(d.notice);
  // Günün özeti
  h += row('<div style="font-size:17px;line-height:27px;color:#1d2939;">' + escapeHtml(r.summary) + '</div>', '24px 28px 22px');
  // Öne çıkan
  if (d.lead) h += '<tr><td class="px" style="padding:22px 28px 24px;background:#fff8e6;border-top:3px solid #fbbf24;font-family:' + FONT + ';">' +
    '<div style="font-size:13px;line-height:18px;font-weight:700;color:#7a5200;margin-bottom:10px;">Günün en önemli gelişmesi</div>' + itemHtml(d.lead, true) + '</td></tr>';
  // Konu bölümleri
  d.groups.forEach(function(g) {
    h += row('<div style="font-size:19px;line-height:26px;font-weight:800;color:#101828;border-bottom:2px solid #101828;padding-bottom:6px;">' + escapeHtml(g.title) + '</div>', '30px 28px 0');
    if (g.brief) {
      h += row(g.items.map(function(n) {
        return '<div style="margin-top:12px;font-size:15px;line-height:23px;color:#344054;"><a href="' + escapeHtml(n.link) + '" style="color:#101828;font-weight:600;text-decoration:underline;">' + escapeHtml(n.text.title) + '</a> <span style="font-size:13px;color:#5b6778;">' + escapeHtml(sourceLabel(n)) + '</span></div>';
      }).join(''), '2px 28px 0');
      return;
    }
    g.items.forEach(function(n, i) { h += row(itemHtml(n), i ? '18px 28px 0' : '16px 28px 0') + (i < g.items.length - 1 ? row('<div style="border-bottom:1px solid #e4e7ec;font-size:1px;line-height:1px;">&nbsp;</div>', '18px 28px 0') : ''); });
  });
  if (r.trends.length) h += row('<div style="font-size:19px;line-height:26px;font-weight:800;color:#101828;border-bottom:2px solid #101828;padding-bottom:6px;">Ortak eğilim</div>' +
    r.trends.map(function(t) { return '<div style="margin-top:12px;font-size:15px;line-height:23px;color:#344054;">' + escapeHtml(t) + '</div>'; }).join(''), '30px 28px 0');
  if (r.tip) h += row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#eaf2ff;border-radius:10px;padding:16px 18px;font-family:' + FONT + ';">' +
    '<div style="font-size:15px;line-height:22px;font-weight:700;color:#0b3a8f;">Bugün deneyin</div><div style="margin-top:4px;font-size:15px;line-height:23px;color:#1d2939;">' + escapeHtml(r.tip) + '</div></td></tr></table>', '30px 28px 0');
  // Paylaşım ve iletişim
  h += row('<div style="border-top:1px solid #d0d5dd;padding-top:22px;font-size:15px;line-height:23px;color:#344054;">Bülten işinize yaradıysa bir arkadaşınıza gönderin; ' +
    '<a href="' + escapeHtml(signupUrl()) + '" style="color:#1550c0;font-weight:600;">' + (siteUrl() ? 'sitemizden' : 'kayıt formundan') + '</a> ücretsiz kaydolabilir.</div>' +
    '<div style="margin-top:10px;font-size:15px;line-height:23px;color:#344054;">' + (d.contact || d.leave ?
      'Görüşünüzü bu maili yanıtlayarak iletebilirsiniz. Almak istemiyorsanız <a href="' + (d.leave || 'mailto:' + escapeHtml(d.contact) + '?subject=' + encodeURIComponent('AI Ürün Radarı: listeden çıkar')) + '" style="color:#1550c0;font-weight:600;">listeden çıkın</a>.' :
      'Görüşleriniz için ya da listeden çıkmak isterseniz bu maili yanıtlayın.') + '</div>', '32px 28px 0');
  h += row('<div style="font-size:12px;line-height:19px;color:#5b6778;">' + (d.sources.total ? d.sources.total + ' kaynağın ' + d.sources.ok + ' tanesi tarandı. ' : '') +
    'Haberler yapay zekâ ile seçilip yazılır ve kaynağıyla otomatik karşılaştırılır; yine de önemli kararlardan önce kaynağı kontrol edin. Etki puanı tahminidir.<br>© ' + year + ' AI Ürün Radarı</div>', '18px 28px 28px');
  return '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    '<title>AI Ürün Radarı</title><style>@media (max-width:480px){.px{padding-left:18px!important;padding-right:18px!important}.wrap{padding:0!important}}</style></head>' +
    '<body style="margin:0;padding:0;background:#e9edf2;">' +
    '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">' + escapeHtml(r.summary) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e9edf2;"><tr><td align="center" class="wrap" style="padding:20px 8px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background:#ffffff;border-radius:12px;text-align:left;">' + h + '</table></td></tr></table></body></html>';
}
function buildPlainText(d) {
  const r = d.report, out = ['AI ÜRÜN RADARI', d.date].concat(d.web ? ['Sitede oku: ' + d.web] : [], ['']);
  if (d.notice) out.push(trUpper(d.notice.title), '', d.notice.intro, d.notice.points.concat(siteUrl() ? [d.notice.archivePoint] : []).map(function(x) { return '- ' + x; }).join('\n'), '',
    d.notice.feedback, d.notice.share + d.notice.shareLink + ': ' + signupUrl(), d.notice.sign, '');
  out.push(r.summary, '');
  const add = function(n) {
    const b = ACCESS_BADGES[n.facts.access];
    out.push('* ' + n.text.title, '  ' + n.facts.company + (b ? ' | ' + b[0] : '') + ' | Etki ' + n.score + '/100');
    if (n.text.summary) out.push('  ' + n.text.summary);
    if (n.text.why) out.push('  Neden önemli: ' + n.text.why);
    out.push('  ' + n.link, '');
  };
  if (d.lead) { out.push('GÜNÜN EN ÖNEMLİ GELİŞMESİ', ''); add(d.lead); }
  d.groups.forEach(function(g) { out.push(trUpper(g.title), ''); g.items.forEach(add); });
  if (r.trends.length) out.push('ORTAK EĞİLİM', '', r.trends.map(function(t) { return '- ' + t; }).join('\n'), '');
  if (r.tip) out.push('BUGÜN DENEYİN', '', r.tip, '');
  out.push('--', 'Arkadaşınıza önerin: ' + signupUrl(), d.leave ? 'Görüşlerinizi bu maili yanıtlayarak iletebilirsiniz. Listeden çıkmak için: ' + d.leave : d.contact ? 'Görüş ve listeden çıkma: ' + d.contact : 'Görüşleriniz için ya da listeden çıkmak isterseniz bu maili yanıtlayın.',
    'Haberler yapay zekâ ile hazırlanır; önemli kararlardan önce kaynağı kontrol edin. Etki puanı tahminidir.');
  return out.join('\n');
}
