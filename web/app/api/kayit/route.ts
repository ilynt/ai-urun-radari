import { INTERESTS } from "@/lib/constants";
import { govde, sinirAsildi, yabanciKaynak } from "@/lib/istek";
import { kaydet } from "@/lib/radar";

export const maxDuration = 30;

const metin = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (yabanciKaynak(req)) return Response.json({ error: "origin" }, { status: 403 });
  const b = await govde(req);
  if (!b) return Response.json({ error: "json" }, { status: 400 });
  if (metin(b.website, 200)) return Response.json({ ok: true }); // tuzak alan: yalnız botlar doldurur
  if (sinirAsildi(req, "kayit")) return Response.json({ error: "limit" }, { status: 429 });

  const email = metin(b.email, 201).toLowerCase();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 200) return Response.json({ error: "invalid" }, { status: 422 });
  const interests = Array.isArray(b.interests) ? INTERESTS.filter((x) => (b.interests as unknown[]).includes(x)) : [];

  const sonuc = await kaydet({ email, name: metin(b.name, 80), interests, note: metin(b.note, 1000) });
  if (sonuc === "ok") return Response.json({ ok: true });
  return Response.json({ error: sonuc }, { status: sonuc === "invalid" ? 422 : sonuc === "not_configured" ? 503 : 502 });
}
