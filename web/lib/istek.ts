const PENCERE_MS = 10 * 60 * 1000;
const EN_COK = 5;
const istekler = new Map<string, number[]>();

/** Sunucu örneği başına, IP'ye göre kaba sınır. Kesin sınır Apps Script tarafındadır (günlük kayıt sayısı). */
export function sinirAsildi(req: Request, alan: "kayit" | "cik") {
  const ip = `${alan} ${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "bilinmiyor"}`;
  const now = Date.now();
  const son = (istekler.get(ip) ?? []).filter((t) => now - t < PENCERE_MS);
  son.push(now);
  if (istekler.size > 5000) istekler.clear();
  istekler.set(ip, son);
  return son.length > EN_COK;
}

/** Tarayıcıdan gelen istek yalnız bu siteden kabul edilir (Origin yoksa, "null" ya da bozuksa reddedilir). */
export function yabanciKaynak(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host !== req.headers.get("host");
  } catch {
    return true;
  }
}

/** Gövdeyi en çok 10 KB olarak okur; JSON nesnesi değilse null döner. */
export async function govde(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const metin = await req.text();
    if (metin.length > 10_000) return null;
    const v: unknown = JSON.parse(metin);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
