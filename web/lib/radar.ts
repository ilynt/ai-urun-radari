import "server-only";
import { unstable_cache } from "next/cache";

// Bülten verisi ve kayıtlar Apps Script web uygulamasında durur (bot deposundaki 92_site.gs).
// Yalnız sunucudan çağrılır; gizli anahtar istek gövdesinde gider, tarayıcıya hiç ulaşmaz.

export type Haber = {
  company: string;
  product: string;
  topic: string;
  access: string;
  title: string;
  summary: string;
  why: string;
  link: string;
  source: string;
  score: number;
  brief: boolean;
};
export type Bulten = {
  date: string;
  subject: string;
  summary: string;
  trends: string[];
  tip: string;
  minutes: number;
  counts: { sources: number; sourcesOk: number; candidates: number; productNews: number; events: number; published: number };
  items: Haber[];
};
export type BultenOzeti = { date: string; subject: string; summary: string; count: number; companies: string[] };

export const BULTEN_TAG = "bultenler";
export const isDate = (s: string) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
// Panele yapıştırırken kalan boşluk bağlantıyı bozmasın.
const ayar = () => ({ url: process.env.RADAR_API_URL?.trim() ?? "", secret: process.env.RADAR_SECRET?.trim() ?? "" });
export const isConfigured = () => !!ayar().url && !!ayar().secret;

async function call<T>(payload: Record<string, unknown>): Promise<T> {
  const { url, secret } = ayar();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, secret }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Radar API: HTTP ${res.status}`);
  if (!res.headers.get("content-type")?.includes("json")) throw new Error("Radar API: JSON yerine sayfa döndü. Adres /exec ile mi bitiyor, erişim Herkes mi?");
  return (await res.json()) as T;
}

/** Okuma istekleri geçici hatada bir kez daha denenir; zaman aşımında denenmez. Kayıt ve çıkış yinelenmez. */
async function oku<T>(payload: Record<string, unknown>): Promise<T> {
  try {
    return await call<T>(payload);
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") throw e;
    return call<T>(payload);
  }
}

const m = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const liste = (v: unknown) => (Array.isArray(v) ? v : []);
const adres = (v: unknown) => (/^https?:\/\//i.test(m(v)) ? m(v) : "");

/** Tablodan gelen veri elle bozulmuş olabilir: eksik alan sayfayı düşürmesin, geçersiz kayıt listelenmesin. */
function ozetDuzelt(v: Partial<BultenOzeti> | null): BultenOzeti | null {
  if (!v || !isDate(m(v.date)) || !m(v.subject)) return null;
  return { date: m(v.date), subject: m(v.subject), summary: m(v.summary), count: n(v.count), companies: liste(v.companies).map(m).filter(Boolean) };
}
function bultenDuzelt(v: Partial<Bulten> | null | undefined, date: string): Bulten | null {
  if (!v || v.date !== date || !m(v.subject)) return null;
  const items = (liste(v.items) as Partial<Haber>[])
    .filter((h) => h && m(h.title) && adres(h.link))
    .map((h) => ({ company: m(h.company), product: m(h.product), topic: m(h.topic), access: m(h.access), title: m(h.title), summary: m(h.summary), why: m(h.why), link: adres(h.link), source: m(h.source), score: n(h.score), brief: !!h.brief }));
  if (!items.length) return null;
  const c: Partial<Bulten["counts"]> = v.counts ?? {};
  return {
    date,
    subject: m(v.subject),
    summary: m(v.summary),
    trends: liste(v.trends).map(m).filter(Boolean),
    tip: m(v.tip),
    minutes: n(v.minutes) || 1,
    counts: { sources: n(c.sources), sourcesOk: n(c.sourcesOk), candidates: n(c.candidates), productNews: n(c.productNews), events: n(c.events), published: items.length },
    items,
  };
}

const fetchList = unstable_cache(
  async () => {
    const r = await oku<{ ok: boolean; issues?: Partial<BultenOzeti>[] }>({ action: "list" });
    if (!r.ok || !r.issues) throw new Error("Radar API: liste alınamadı");
    return r.issues.map(ozetDuzelt).filter((x) => x !== null);
  },
  ["bulten-listesi"],
  { tags: [BULTEN_TAG], revalidate: 3600 },
);
// Her günün kendi etiketi var: yeni bülten gelince eski günler yeniden çekilmez.
export const gunEtiketi = (date: string) => `bulten-${date}`;
const fetchIssue = (date: string) =>
  unstable_cache(
    async () => {
      const r = await oku<{ ok: boolean; issue?: Partial<Bulten> | null }>({ action: "issue", date });
      const b = r.ok ? bultenDuzelt(r.issue, date) : null;
      if (!b) throw new Error(`Radar API: ${date} bülteni alınamadı`); // hata önbelleğe girmez
      return b;
    },
    ["bulten", date],
    { tags: [gunEtiketi(date)], revalidate: 3600 },
  )();

/** Yeniden eskiye bültenler. Servis yanıt vermezse hata fırlatır: derleme durur ve yayındaki sürüm kalır, boş site yayımlanmaz. */
export async function getBultenler(): Promise<BultenOzeti[]> {
  return isConfigured() ? fetchList() : [];
}
/** Arşivde olmayan gün için servise gidilmez. */
export async function getBulten(date: string): Promise<Bulten | null> {
  if (!isDate(date) || !(await getBultenler()).some((b) => b.date === date)) return null;
  return fetchIssue(date);
}

export type KayitSonucu = "ok" | "not_configured" | "invalid" | "failed";
export async function kaydet(d: { email: string; name: string; interests: string[]; note: string }): Promise<KayitSonucu> {
  if (!isConfigured()) return "not_configured";
  try {
    const r = await call<{ ok: boolean; error?: string }>({ action: "signup", ...d });
    return r.ok ? "ok" : r.error === "invalid_fields" ? "invalid" : "failed";
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return "failed";
  }
}

export async function listedenCik(token: string): Promise<"ok" | "invalid" | "failed"> {
  if (!isConfigured()) return "failed";
  try {
    const r = await call<{ ok: boolean; error?: string }>({ action: "leave", token });
    return r.ok ? "ok" : r.error === "invalid_token" ? "invalid" : "failed";
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return "failed";
  }
}
