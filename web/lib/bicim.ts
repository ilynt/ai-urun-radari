const opts = { timeZone: "UTC" } as const;
const at = (date: string) => new Date(`${date}T12:00:00Z`);
export const uzunTarih = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, day: "numeric", month: "long", year: "numeric", weekday: "long" });
export const kisaTarih = (d: string) => at(d).toLocaleDateString("tr-TR", { ...opts, day: "numeric", month: "long" });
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
