// Türkçe terim sözlüğü ve deterministik dil/sadakat denetimi. İstem ve denetim aynı sözlüğü kullanır.

const GLOSSARY = [
  ['AI agent', 'AI ajanı', 'ajans'], ['agentic', 'ajan tabanlı', 'ajansal, ajantik'], ['artificial intelligence', 'yapay zekâ (kısa: AI)', ''],
  ['general availability / generally available', 'genel kullanıma açıldı', ''], ['public preview', 'herkese açık önizleme', 'halka açık'],
  ['research preview', 'araştırma önizlemesi', ''], ['waitlist', 'bekleme listesi', ''], ['early access', 'erken erişim', ''],
  ['open weights', 'açık ağırlıklı', 'açık kaynak (aynı şey değildir)'], ['open source', 'açık kaynak', ''],
  ['inference', 'çıkarım (gerekirse "modeli çalıştırma")', ''], ['fine-tuning', 'ince ayar', ''], ['reasoning', 'akıl yürütme', 'muhakeme'],
  ['context window', 'bağlam penceresi', ''], ['embedding', 'gömme (embedding)', ''], ['benchmark', 'kıyaslama testi', ''],
  ['rate limit / usage limit', 'kullanım sınırı', 'oran sınırı'], ['throughput', 'işlem hacmi', ''], ['latency', 'gecikme', ''],
  ['prompt', 'istem (prompt)', 'komut istemi'], ['guardrails', 'güvenlik kuralları', 'korkuluk'], ['workflow', 'iş akışı', ''],
  ['frontier model', 'en gelişmiş model', 'sınır modeli, öncü sınır'], ['tool use / tool calling', 'araç kullanımı', ''], ['multimodal', 'çok kipli', ''],
  ['speech-to-text / transcription', 'konuşmayı yazıya dökme', 'transkripsiyon'], ['text-to-speech', 'metin seslendirme', ''], ['voiceover', 'seslendirme', ''], ['low-confidence', 'güven skoru düşük', 'düşük güvenli'],
  ['generative / non-generative', 'üretken / üretken olmayan', 'üretici olmayan'], ['semantic layer', 'anlam katmanı', ''], ['red team', 'saldırı testi (red team)', ''], ['deployment', 'dağıtım, devreye alma', ''],
  ['endpoint', 'uç nokta', ''], ['repository', 'depo (repository)', ''], ['pull request', 'pull request', 'çekme isteği'], ['token', 'token', 'jeton'],
  ['app', 'uygulama', ''], ['AI agent adı olarak "agent"', 'ajan (Gemini agent → Gemini ajanı)', ''],
  ['API, SDK, CLI, GPU, MCP, RAG, IDE', 'aynen kalır', '']
];
function glossaryText() {
  return GLOSSARY.map(function(g) { return '- ' + g[0] + ' → ' + g[1] + (g[2] ? ' (kullanma: ' + g[2] + ')' : ''); }).join('\n');
}

const BANNED = [
  [/\d\s*kat(?:tan|ı|ından)?(?:\s+(?:fazla|daha|çok))*\s+(?:az|düşük|ucuz|küçük|hafif)(?![a-zçğıöşü])/i, '"5 kat daha az" Türkçede bozuk; kesirle ve yazıyla söyle: "beşte biri", "beşte birinden az", "yarı fiyatına" (yüzdeye çevirme)'],
  [/(?<!(?:fiyat|ücret|bedel|abonelik)[^.;]*)(?:dolar|avro|euro|lira|TL)['’]?[yn]?[ae] çıkar(?:dı|ıyor|ıldı)/i, '"… dolara çıkardı" zam gibi okunuyor; ürün için "… dolardan kullanıma sundu" yaz'],
  [/genel (?:açıldı|açtı)/i, '"genel kullanıma açıldı" ya da "yayımlandı" yaz'],
  [/model(?:ini|lerini|i|leri)?(?:nin [a-zçğıöşü]+)? açtı(?![a-zçğıöşü])|['’][yn]?[ıiuü] açtı(?=\.|$|\s[A-ZÇĞİÖŞÜ])|(?:^|[^a-zçğıöşü])önizle(?:n)?di(?![a-zçğıöşü])/, 'yanlış fiil: model/ürün için "yayımladı", "kullanıma sundu", "önizleme olarak yayımladı" yaz'],
  [/yeni bir seçenek (?:ekl|sun|ol)|seçeneklerini (?:artır|genişlet)/i, 'içi boş cümle; somut etki yaz ya da why alanını boş bırak'],
  [/\b(?:spend|output|input|workflow|insight|framework'ü)(?=['\s.,])/i, 'İngilizce sözcük kalmış; Türkçesini yaz'],
  [/kayna(?:k|ğın) başlı|başlığ(?:a|ına) göre|kaynağa göre/i, 'kaynağa atıf yapma; haberi doğrudan yaz'],
  [/(?:^|[^a-zçğıöşü])ajans(?:ı|lar|ları|ın|ının|a|ta)?(?![a-zçğıöşü])/i, 'agent için "ajan" kullan, "ajans" değil'], [/ajansal|ajantik/i, '"ajan tabanlı" kullan'],
  [/(?:^|[^a-zçğıöşü])bu (?:yazı|gönderi|makale|blog yazısı)(?:da|de|nda|nde)?(?![a-zçğıöşü])/i, 'blog dilini kopyalama ("bu yazıda")'], [/gösterilmektedir|anlatılmaktadır|sunulmaktadır|sağlamaktadır|edilmektedir|olanak tanı(?:yor|r|maktadır)|imkân(?:ı)? (?:sunuyor|tanıyor)|imkanı? (?:sunuyor|tanıyor)/i, 'kalıp fiil; doğrudan ne yaptığını söyle'],
  [/devrim|çığır|oyun(?:u)? değiştir|paradigma|benzersiz|muhteşem|heyecan verici|göz kamaştır/i, 'abartı ifadesi'],
  [/rekabet avantajı|kullanıcı deneyimini (?:iyileştir|geliştir|artır|zenginleştir)|sektör(?:de|ün|deki|ü) (?:önemli|dönüş|rekabet|dinamik)|dikkat çek(?:iyor|en|ti)|önemli (?:bir )?(?:adım|yenilik|gelişme)|öne çıkıyor|ön planda|yeni bir boyut|yaygınlaşıyor/i, 'klişe; somut bilgi yaz'],
  [/transkripsiyon/i, '"yazıya dökme" kullan'], [/komut istemi/i, '"istem" kullan'], [/\bjeton/i, '"token" kullan'], [/halka açık önizleme/i, '"herkese açık önizleme" kullan'],
  [/\b(?:January|February|March|April|June|July|August|September|October|November|December)\b/, 'ay adını Türkçe yaz'],
  [/bakmaya değer|denemek isteyen(?:ler)?(?:e| için)|ilgili bir seçenek|hitap ediyor|değerlendiren ekipler için/i, 'içi boş cümle; somut etki yaz ya da why alanını boş bırak'],
  [/\b(?:relevant|features?|apps?|updates?|tools?|users?|release[sd]?|launch(?:es|ed)?|support|surface|agents?|use case)\b(?=[\s'.,]|$)/, 'İngilizce sözcük kalmış; Türkçesini yaz (resmî ürün adıysa tırnak içine al)'],
  [/\sand\s/, 'İngilizce "and" kalmış; "ve" yaz'],
  [/\b(?:the|with|from|now|available|which|their)\b(?=\s+[a-z])/, 'İngilizce kalıntı var']
];
/** Metindeki dil kusurları. Alıntı içindeki ürün adları denetlenmez. */
function languageIssues(text) {
  const t = String(text || '').replace(/"[^"]{2,60}"|“[^”]{2,60}”/g, ' ');
  const issues = BANNED.filter(function(b) { return b[0].test(t); }).map(function(b) { return b[1]; });
  return hasUnclearPrice(t) ? issues.concat('fiyatın neye ait olduğunu yaz ("1 milyon token başına 0,30 dolar", "aylık 20 dolar"); kaynak birimi söylemiyorsa fiyatı hiç yazma') : issues;
}
/** Birimi yazılmamış fiyat var mı? 5'in altındaki tutar kullanım birimi ister; büyük tutarda plan veya cihaz fiyatı da yeterlidir. */
function hasUnclearPrice(text) {
  const usage = /token|başına|dakika|saat|saniye|istek|sorgu|görsel|karakter|sayfa|aylık|ayda|günlük|günde|yıllık|yılda/i;
  const wide = /plan|abone|üyelik|paket|kredi|kullanıcı|kişi|fiyat|ücret|bedel|satış|satıl|cihaz|indirim|bütçe|harca|ödül|yatırım|değer|gelir/i;
  return String(text).split(/[.;!?](?=\s|$)/).some(function(s) {
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:ABD )?(?:dolar|avro|euro|lira|TL|sent)|\$\s?(\d+(?:[.,]\d+)?)/i);
    if (!m || usage.test(s)) return false;
    return Number((m[1] || m[2]).replace(',', '.')) < 5 || !wide.test(s);
  });
}
const NUMBER_WORDS = {zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  half: 50, quarter: 25, double: 2, doubles: 2, twice: 2, triple: 3, triples: 3, january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12};
const NUMBER_SCALES = {k: 1e3, thousand: 1e3, bin: 1e3, m: 1e6, mn: 1e6, million: 1e6, milyon: 1e6, b: 1e9, bn: 1e9, billion: 1e9, milyar: 1e9, trillion: 1e12, trilyon: 1e12};
/** Metindeki sayıların olası değerleri: "1.500" hem 1500 hem 1,5; "200K" hem 200 hem 200000. */
function numberValues(text) {
  const out = [];
  String(text || '').replace(/(\d{1,2})\.(\d{1,2})\.(20\d\d)/g, '$1 $2 $3').replace(/(\d+(?:[.,:]\d+)*)(?:\s*(k|thousand|bin|mn|m|million|milyon|bn|b|billion|milyar|trillion|trilyon)(?![a-zçğıöşü]))?/gi, function(all, num, unit) {
    const values = [], seps = num.replace(/\d/g, '');
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(num)) values.push(Number(num.replace(/[.,]/g, '')));
    if (!seps) values.push(Number(num)); else if (seps.length === 1 && seps !== ':') values.push(Number(num.replace(',', '.')));
    const scale = unit ? NUMBER_SCALES[unit.toLowerCase()] : 1;
    out.push({raw: num, values: (values.length ? values : [num]).reduce(function(a, v) { return a.concat(typeof v === 'number' && scale > 1 ? [v, v * scale] : [v]); }, []).map(String)});
    return all;
  });
  return out;
}
/** Türkçe metindeki, kaynakta karşılığı olmayan sayılar (uydurma ayrıntının en güçlü işareti). */
function unsupportedNumbers(text, evidence) {
  const known = Object.create(null);
  numberValues(evidence).forEach(function(n) { n.values.forEach(function(v) { known[v] = true; }); });
  (String(evidence).toLowerCase().match(/[a-z]+/g) || []).forEach(function(w) { if (NUMBER_WORDS[w] !== undefined) known[NUMBER_WORDS[w]] = true; });
  return Array.from(new Set(numberValues(text).filter(function(n) { return !n.values.some(function(v) { return known[v]; }); }).map(function(n) { return n.raw; })));
}
