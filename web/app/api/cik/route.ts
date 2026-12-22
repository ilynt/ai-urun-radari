import { govde, sinirAsildi, yabanciKaynak } from "@/lib/istek";
import { listedenCik } from "@/lib/radar";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (yabanciKaynak(req)) return Response.json({ error: "origin" }, { status: 403 });
  const k = (await govde(req))?.k;
  if (typeof k !== "string" || !/^[\w-]{43}$/.test(k)) return Response.json({ error: "invalid" }, { status: 422 });
  if (sinirAsildi(req, "cik")) return Response.json({ error: "limit" }, { status: 429 });
  const sonuc = await listedenCik(k);
  return sonuc === "ok" ? Response.json({ ok: true }) : Response.json({ error: sonuc }, { status: sonuc === "invalid" ? 422 : 502 });
}
