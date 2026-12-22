import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { SITE_URL } from "@/lib/constants";
import { govde } from "@/lib/istek";
import { BULTEN_TAG, gunEtiketi, isDate } from "@/lib/radar";

const INDEXNOW_KEY = "a7f3b8c1d4e29f5a6b7c8d9e0f1a2b3c"; // herkese açık: public/ altındaki aynı adlı dosya

/** Arama motorlarına yeni sayfayı bildirir. Hatası siteyi ve botu etkilemez. */
async function aramaMotorlarinaBildir(date: string) {
  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE_URL).hostname, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: [SITE_URL, `${SITE_URL}/arsiv`, `${SITE_URL}/bulten/${date}`] }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) console.error("IndexNow: HTTP", r.status);
  } catch (e) {
    console.error("IndexNow:", e instanceof Error ? e.message : e);
  }
}

// Bot yeni bülteni arşive yazınca çağırır; site bekletmeden güncellenir.
export async function POST(req: Request) {
  const secret = process.env.RADAR_SECRET?.trim();
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== want.length || !timingSafeEqual(given, want)) return Response.json({ error: "unauthorized" }, { status: 401 });
  revalidateTag(BULTEN_TAG);
  ["/", "/arsiv", "/rss.xml", "/sitemap.xml"].forEach((yol) => revalidatePath(yol));
  const date = (await govde(req))?.date;
  if (typeof date === "string" && isDate(date)) {
    revalidateTag(gunEtiketi(date));
    revalidatePath(`/bulten/${date}`);
    if (process.env.VERCEL_ENV === "production") after(() => aramaMotorlarinaBildir(date));
  }
  return Response.json({ ok: true });
}
