/**
 * AI Ürün Radarı v5 — Google Apps Script (V8)
 *
 * Akış: kaynakları topla → tekrarları ele → sınıflandır (LLM) → olayları eşle (gün içi + son 45 gün)
 *       → puanla (kod) → Türkçe yaz (LLM) → doğrula (kod + LLM) → raporla → gönder.
 *
 * Script Properties:
 *   OPENAI_KEY     (zorunlu)  OpenAI API anahtarı
 *   MAIL_LIST_SHEET_ID (zorunlu) Abone tablosunun kimliği: tablo adresinde /d/ ile /edit arasındaki bölüm
 *   CONTACT_EMAIL  (önerilir) Mail altındaki iletişim adresi ve yanıt adresi
 *   OWNER_EMAIL    (isteğe bağlı) Hata uyarılarının gideceği adres; yoksa CONTACT_EMAIL, o da yoksa bu hesabın adresi
 *   TEST_EMAIL     (test için) Test maillerinin gideceği tek adres
 *   SITE_URL, SITE_SECRET  (isteğe bağlı) Bülten sitesi: arşiv ve siteden kayıt (92_site bölümü)
 */
const CONFIG = {
  VERSION: '5.1',
  // Modeller: 14 Ocak 2027'de kapanan gpt-4o-mini'nin yerine.
  MODEL_ANALYZE: 'gpt-5.4-mini',  // sınıflandırma ve bilgi çıkarma
  MODEL_MATCH:   'gpt-5.4',       // aynı olayı anlatan haberleri eşleme
  MODEL_WRITE:   'gpt-5.4',       // Türkçe yazım ve günlük özet
  MODEL_VERIFY:  'gpt-5.4',       // yazılan metni kaynağa karşı denetleme
  MODEL_FALLBACK: {'gpt-5.4': 'gpt-5.4-mini', 'gpt-5.4-mini': 'gpt-5.4'},
  EFFORT_ANALYZE: 'low', EFFORT_MATCH: 'low', EFFORT_WRITE: 'low', EFFORT_VERIFY: 'low',

  MAIL_LIST_SHEET_NAME: 'Form Yanıtları 1',
  SIGNUP_FORM_URL: 'https://forms.gle/mWKvXgTJbZNVwHKk9',
  EMAIL_NAME: 'AI Ürün Radarı',

  TIME_ZONE: 'Europe/Istanbul', SEND_HOUR: 18,

  // Aday havuzu
  HOURS_LOOKBACK: 96,        // hafta sonu + kaçan bir günü kapsar; tekrarları bellek önler
  PER_FEED_LIMIT: 25,        // tazelik süzgecinden SONRA kaynak başına en çok haber
  PER_QUERY_LIMIT: 14,       // Google News sorgusu başına
  MAX_ANALYZE: 200, ANALYZE_BATCH: 8, PARALLEL_CALLS: 8,
  MIN_FEED_SUCCESS_RATIO: 0.5, MIN_ANALYZE_SUCCESS_RATIO: 0.7,

  // Seçim
  CONFIDENCE_MIN: 60, SCORE_MIN: 45, MAX_ITEMS: 12, MAX_PER_COMPANY: 3, MAX_BRIEF: 3,
  WRITE_BATCH: 4, MAX_THIN_PAGES: 40,

  // Bellek (Script Properties: değer başına 9 KB, toplam 500 KB)
  LEGACY_CACHE_KEY: 'AI_FI_SEEN_HASHES', CACHE_TTL_DAYS: 14,
  SEEN_PREFIX: 'AI_FI_V4_SEEN_', SEEN_SHARD_LIMIT: 150,
  LEDGER_KEY: 'AI_FI_V5_LEDGER', LEDGER_DAYS: 45, LEDGER_MAX: 500, LEDGER_MAX_BYTES: 100000,
  PENDING_KEY: 'AI_FI_V4_PENDING', LAST_DATE_KEY: 'AI_FI_V4_LAST_DATE',
  FEED_HEALTH_KEY: 'AI_FI_V5_FEED_HEALTH', ALERT_KEY: 'AI_FI_V5_LAST_ALERT', RETRY_KEY: 'AI_FI_V5_RETRY',
  MAX_PENDING_BYTES: 160000, MAX_RECIPIENTS: 1000, RECIPIENT_WARN: 90,  // ücretsiz Gmail: günde 100 alıcı

  // Çalışma sınırları (Apps Script: çalıştırma başına 6 dk)
  MAX_RUN_MS: 300000, API_ATTEMPTS: 4, API_MAX_TOKENS: 9000,
  RETRY_LIMIT: 2, RETRY_MINUTES: 20, FEED_ALERT_AFTER: 5
};
let RUN_DEADLINE = 0;
let LAST_FETCH_STATS = null;
let RUN_USAGE = {};
