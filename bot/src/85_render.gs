// Mail görünümü: tablo tabanlı, mobil öncelikli HTML ve düz metin sürümü.

const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
// Sitedeki renkler: mürekkep, ikincil metin, bağlantı mavisi, sarı, çizgi.
const INK = '#14213a', MUTED = '#4a5872', BLUE = '#1550c0', YELLOW = '#ffc02e', LINE = '#d9dfe8';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SECTIONS = [['model', 'Modeller'], ['agent', 'AI ajanları'], ['developer', 'Geliştirici araçları'], ['app', 'Uygulamalar'],
  ['infrastructure', 'Altyapı'], ['device', 'Cihazlar'], ['pricing', 'Fiyat ve sınırlar'], ['other', 'Diğer gelişmeler']];
const ACCESS_BADGES = {ga: ['Kullanıma açık', '#e7f6ec', '#17643a'], preview: ['Önizleme', '#fdf3dc', '#7a5200'],
  waitlist: ['Sınırlı erişim', '#fdeceb', '#96281b'], future: ['Yakında', '#eceafd', '#4334a5']};

function escapeHtml(s) {
  return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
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
/** archived: true ise başlığa sitedeki sayfanın bağlantısı konur; verilmezse (test maili) kişiye özel çıkış bağlantısı kullanılmaz. */
function renderEmail(report, items, archived) {
  const now = new Date(), contact = contactEmail();
  const d = {report: report, items: items, lead: items[0] || null, groups: groupByTopic(items.slice(1)), contact: contact,
    date: trDate(now, true) + ' ' + TR_DAYS[localDay(now)], minutes: readingMinutes(report, items),
    companies: Array.from(new Set(items.map(function(n) { return n.facts.company; }))).length,
    sources: LAST_FETCH_STATS || {ok: 0, total: 0}, notice: pendingNotice(), web: archived && siteUrl() ? siteUrl() + '/bulten/' + localDate(now) : '', leave: archived !== undefined && siteReady() ? SITE.LEAVE_MARK : ''};
  const message = {subject: '🧠 ' + (report.subject || 'Bugün sakin: yeni ürün haberi yok') + ' · ' + trDate(now), body: buildPlainText(d), htmlBody: buildHtmlEmail(d), name: CONFIG.EMAIL_NAME};
  if (contact) message.replyTo = contact;
  // Gmail 102 KB üstünü kırpar (aktarım kodlaması metni büyütür, pay bırakılır): sığmazsa en düşük puanlı haber çıkarılıp yeniden kurulur.
  if (items.length > 1 && Utilities.newBlob(message.htmlBody).getBytes().length > 80000) return renderEmail(report, items.slice(0, -1), archived);
  return message;
}
/** Çoğu haber zaten kullanıma açıktır; yalnız istisnalar işaretlenir. */
function badge(access) {
  const b = access === 'ga' ? null : ACCESS_BADGES[access];
  return b ? '<span style="display:inline-block;background:' + b[1] + ';color:' + b[2] + ';font-size:13px;line-height:20px;font-weight:600;padding:0 8px;border-radius:4px;white-space:nowrap;">' + b[0] + '</span>' : '';
}
function paragraph(inner, top, style) { return '<p style="margin:' + top + 'px 0 0;font-size:16px;line-height:25px;color:' + INK + ';' + (style || '') + '">' + inner + '</p>'; }
function anchor(url, text) { return '<a href="' + escapeHtml(url) + '" style="color:' + BLUE + ';text-decoration:underline;font-weight:600;">' + escapeHtml(text) + '</a>'; }
function heading(text) { return '<h2 style="margin:0;font-size:20px;line-height:27px;font-weight:800;color:' + INK + ';border-top:2px solid ' + INK + ';padding-top:12px;">' + escapeHtml(text) + '</h2>'; }
function itemHtml(n, lead) {
  const f = n.facts, t = n.text;
  return paragraph('<strong>' + escapeHtml(f.company) + '</strong>' + (badge(f.access) ? ' &nbsp;' + badge(f.access) : ''), 0, 'font-size:15px;line-height:22px;') +
    '<h3 style="margin:' + (lead ? 6 : 3) + 'px 0 0;font-size:' + (lead ? '25px;line-height:32px' : '18px;line-height:25px') + ';font-weight:800;color:' + INK + ';">' +
      '<a href="' + escapeHtml(n.link) + '" style="color:' + INK + ';text-decoration:none;">' + escapeHtml(t.title) + '</a></h3>' +
    (t.summary ? paragraph(escapeHtml(t.summary), 8) : '') +
    (t.why ? paragraph('<strong>Neden önemli:</strong> ' + escapeHtml(t.why), 8) : '') +
    paragraph('Kaynak: ' + anchor(n.link, sourceLabel(n)) + ' &nbsp;&nbsp; Etki ' + n.score + '/100', 10, 'font-size:14px;line-height:21px;color:' + MUTED + ';');
}
/** "Kısa kısa" satırının başındaki şirket adı; başlık zaten şirketle başlıyorsa boş. */
function briefCompany(n) { return normalizeText(n.text.title).indexOf(normalizeText(n.facts.company)) === 0 ? '' : n.facts.company + ': '; }
function row(inner, style) { return '<tr><td class="px" style="padding:' + (style || '0 28px') + ';font-family:' + FONT + ';word-break:break-word;">' + inner + '</td></tr>\n'; }
function noticeHtml(n) {
  const points = n.points.map(escapeHtml).concat(siteReady() ? [escapeHtml(n.archivePoint) + anchor(siteUrl() + '/arsiv', n.archiveLink) + '.'] : []);
  return '<tr><td class="px" style="padding:22px 28px 24px;background:#f1f4f9;font-family:' + FONT + ';word-break:break-word;">' +
    '<h2 style="margin:0;font-size:20px;line-height:27px;font-weight:800;color:' + INK + ';">' + escapeHtml(n.title) + '</h2>' + paragraph(escapeHtml(n.intro), 8) +
    '<ul style="margin:8px 0 0 20px;padding:0;font-size:16px;line-height:25px;color:' + INK + ';">' + points.map(function(x) { return '<li style="margin:4px 0 0;">' + x + '</li>'; }).join('') + '</ul>' +
    paragraph(escapeHtml(n.feedback), 12) + paragraph(escapeHtml(n.share) + anchor(signupUrl(), n.shareLink) + '. ' + escapeHtml(n.sign), 12) + '</td></tr>\n';
}
function leaveUrl(d) { return d.leave || 'mailto:' + d.contact + '?subject=' + encodeURIComponent('AI Ürün Radarı: listeden çıkar'); }
function buildHtmlEmail(d) {
  const r = d.report, year = new Date().getFullYear();
  let h = '';
  // Başlık
  h += '<tr><td class="px" style="background:' + YELLOW + ';padding:22px 28px 20px;font-family:' + FONT + ';">' +
    '<h1 style="margin:0;font-size:22px;line-height:28px;font-weight:800;color:' + INK + ';">AI Ürün Radarı</h1>' +
    '<p style="margin:3px 0 0;font-size:15px;line-height:22px;color:' + INK + ';">' + escapeHtml(d.date) + (d.items.length ? ', ' + d.items.length + ' gelişme, ' + d.minutes + ' dk okuma' : '') +
    (d.web ? ' &nbsp;&nbsp;<a href="' + escapeHtml(d.web) + '" style="color:' + INK + ';text-decoration:underline;font-weight:600;">Sitede oku</a>' : '') + '</p></td></tr>\n';
  if (d.notice) h += noticeHtml(d.notice);
  // Günün özeti
  h += row(paragraph(escapeHtml(r.summary), 0, 'font-size:18px;line-height:28px;'), '24px 28px 0');
  if (d.lead) h += row(heading('Öne çıkan'), '28px 28px 0') + row(itemHtml(d.lead, true), '14px 28px 0');
  // Konu bölümleri
  d.groups.forEach(function(g) {
    h += row(heading(g.title), '32px 28px 0');
    if (g.brief) {
      h += row(g.items.map(function(n) {
        return paragraph((briefCompany(n) ? '<strong>' + escapeHtml(briefCompany(n)) + '</strong>' : '') + anchor(n.link, n.text.title) + ' <span style="font-size:14px;color:' + MUTED + ';">' + escapeHtml(sourceLabel(n)) + '</span>', 12);
      }).join(''), '2px 28px 0');
      return;
    }
    g.items.forEach(function(n, i) { h += row(itemHtml(n), i ? '18px 28px 0' : '14px 28px 0') + (i < g.items.length - 1 ? row('<div style="border-bottom:1px solid ' + LINE + ';font-size:1px;line-height:1px;">&nbsp;</div>', '18px 28px 0') : ''); });
  });
  if (r.trends.length) h += row(heading('Ortak eğilim') + r.trends.map(function(t) { return paragraph(escapeHtml(t), 12); }).join(''), '32px 28px 0');
  if (r.tip) h += row(heading('Bugün deneyin') + paragraph(escapeHtml(r.tip), 12), '32px 28px 0');
  // Paylaşım ve iletişim (duyuru varsa paylaşım çağrısı orada yapılmıştır)
  h += row('<div style="border-top:1px solid ' + LINE + ';font-size:1px;line-height:1px;">&nbsp;</div>' +
    (d.notice ? '' : paragraph('Bülten işinize yaradıysa bir arkadaşınıza gönderin; ' + anchor(signupUrl(), siteUrl() ? 'sitemizden' : 'kayıt formundan') + ' ücretsiz kaydolabilir.', 18)) +
    paragraph(d.contact || d.leave ? 'Görüşünüzü bu maili yanıtlayarak iletebilirsiniz. Almak istemiyorsanız ' + anchor(leaveUrl(d), 'listeden çıkın') + '.' :
      'Görüşleriniz için ya da listeden çıkmak isterseniz bu maili yanıtlayın.', d.notice ? 18 : 10), '32px 28px 0');
  h += row(paragraph((d.sources.total ? d.sources.total + ' kaynağın ' + d.sources.ok + ' tanesi tarandı. ' : '') +
    'Haberler yapay zekâ ile seçilip yazılır ve kaynağıyla otomatik karşılaştırılır; yine de önemli kararlardan önce kaynağı kontrol edin. Etki puanı tahminidir.', 0, 'font-size:14px;line-height:21px;color:' + MUTED + ';') +
    paragraph('Bu maili AI Ürün Radarı\'na kaydolduğunuz için alıyorsunuz. © ' + year + ' Ilynt Labs', 8, 'font-size:14px;line-height:21px;color:' + MUTED + ';'), '18px 28px 30px');
  const table = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
  return '<!DOCTYPE html>\n<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    '<meta name="x-apple-disable-message-reformatting"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">' +
    '<title>AI Ürün Radarı</title><style>table,td{mso-table-lspace:0;mso-table-rspace:0}@media (max-width:600px){.px{padding-left:18px!important;padding-right:18px!important}.wrap{padding:0!important}}</style></head>\n' +
    '<body style="margin:0;padding:0;background:#eceff4;">' +
    // Gelen kutusu önizlemesi: özetten sonra görünmez boşluk, gövde metni önizlemeye karışmasın.
    '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">' + escapeHtml(r.summary) + '&#847;&zwnj;&nbsp;'.repeat(40) + '</div>\n' +
    table + ' style="background:#eceff4;"><tr><td align="center" class="wrap" style="padding:20px 8px;">' +
    // Masaüstü Outlook max-width bilmez; genişlik ona ayrıca verilir.
    '<!--[if mso]><table role="presentation" width="640" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->\n' +
    table + ' style="max-width:640px;background:#ffffff;text-align:left;">\n' + h + '</table>\n<!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>';
}
function buildPlainText(d) {
  const r = d.report, title = function(s) { return s + '\n' + '-'.repeat(s.length); };
  const out = ['AI Ürün Radarı', d.date + (d.items.length ? ', ' + d.items.length + ' gelişme, ' + d.minutes + ' dk okuma' : '')].concat(d.web ? ['Sitede oku: ' + d.web] : [], ['']);
  if (d.notice) out.push(title(d.notice.title), '', d.notice.intro, d.notice.points.concat(siteReady() ? [d.notice.archivePoint + d.notice.archiveLink + ': ' + siteUrl() + '/arsiv'] : []).map(function(x) { return '- ' + x; }).join('\n'), '',
    d.notice.feedback, d.notice.share + d.notice.shareLink + ': ' + signupUrl(), d.notice.sign, '');
  out.push(r.summary, '');
  const add = function(n) {
    if (n.brief) { out.push('* ' + briefCompany(n) + n.text.title + ' (' + sourceLabel(n) + ')', '  ' + n.link, ''); return; }
    const b = n.facts.access === 'ga' ? null : ACCESS_BADGES[n.facts.access];
    out.push('* ' + n.text.title, '  ' + n.facts.company + (b ? ', ' + b[0] : '') + ', etki ' + n.score + '/100');
    if (n.text.summary) out.push('  ' + n.text.summary);
    if (n.text.why) out.push('  Neden önemli: ' + n.text.why);
    out.push('  Kaynak: ' + sourceLabel(n) + ', ' + n.link, '');
  };
  if (d.lead) { out.push(title('Öne çıkan'), ''); add(d.lead); }
  d.groups.forEach(function(g) { out.push(title(g.title), ''); g.items.forEach(add); });
  if (r.trends.length) out.push(title('Ortak eğilim'), '', r.trends.map(function(t) { return '- ' + t; }).join('\n'), '');
  if (r.tip) out.push(title('Bugün deneyin'), '', r.tip, '');
  out.push('--');
  if (!d.notice) out.push('Arkadaşınıza önerin: ' + signupUrl());
  out.push(d.leave ? 'Görüşlerinizi bu maili yanıtlayarak iletebilirsiniz. Listeden çıkmak için: ' + d.leave : d.contact ? 'Görüş ve listeden çıkma: ' + d.contact : 'Görüşleriniz için ya da listeden çıkmak isterseniz bu maili yanıtlayın.',
    'Haberler yapay zekâ ile hazırlanır; önemli kararlardan önce kaynağı kontrol edin. Etki puanı tahminidir.', 'Bu maili AI Ürün Radarı\'na kaydolduğunuz için alıyorsunuz. Ilynt Labs');
  return out.join('\n');
}
