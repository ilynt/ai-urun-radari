const opts = { timeZone: "UTC" } as const;
const at = (date: string) => new Date(`${date}T12:00:00Z`);
export const uzunTarih = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, day: "numeric", month: "long", year: "numeric", weekday: "long" });
export const kisaTarih = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, day: "numeric", month: "long" });
export const tarihYil = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, day: "numeric", month: "long", year: "numeric" });
/** Arama sonucu açıklaması: kelime ortasında kesilmez. */
export const kirp = (s: string, max = 158) => (s.length <= max ? s : `${s.slice(0, max).replace(/[\s,;:.]+\S*$/, "")}…`);
/** Sayfanın asıl adresi ve RSS bağlantısı. */
export const adresler = (yol: string) => ({ canonical: yol, types: { "application/rss+xml": [{ url: "/rss.xml", title: "AI Ürün Radarı" }] } });
export const gunAdi = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, weekday: "long" });
export const ayYil = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, month: "long", year: "numeric" });
/** Yalnız http(s) adresleri bağlantı olur. */
export const guvenliLink = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);

export const KONULAR: [string, string][] = [
  ["model", "Modeller"],
  ["agent", "AI ajanları"],
  ["developer", "Geliştirici araçları"],
  ["app", "Uygulamalar"],
  ["infrastructure", "Altyapı"],
  ["device", "Cihazlar"],
  ["pricing", "Fiyat ve sınırlar"],
  ["other", "Diğer gelişmeler"],
];
export const ERISIM: Record<string, { ad: string; renk: string }> = {
  ga: { ad: "Kullanıma açık", renk: "bg-[#e3f4e9] text-[#17643a]" },
  preview: { ad: "Önizleme", renk: "bg-[#fdf0d0] text-[#6e4a00]" },
  waitlist: { ad: "Sınırlı erişim", renk: "bg-[#fde8e6] text-[#96281b]" },
  future: { ad: "Yakında", renk: "bg-[#eae8fd] text-[#4334a5]" },
};

/** Bülten her iş günü 18:00'de (Türkiye) hazırlanır; kesin gönderim dakikası arşivde tutulmaz. */
export const yayinZamani = (tarih: string) => `${tarih}T18:00:00+03:00`;

/** Haberin sayfa içi bağlantısı: "OpenAI GPT-5.4 çıktı" → "openai-gpt-5-4-cikti". */
export const capa = (s: string) =>
  s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
