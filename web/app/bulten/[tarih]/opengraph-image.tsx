import { uzunTarih } from "@/lib/bicim";
import { ogGorseli, ogSize } from "@/lib/og";
import { getBulten } from "@/lib/radar";

export const alt = "AI Ürün Radarı bülteni";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OgImage({ params }: { params: Promise<{ tarih: string }> }) {
  const { tarih } = await params;
  const b = await getBulten(tarih);
  return ogGorseli({ baslik: b?.subject ?? "AI dünyasında bugün ne çıktı?", alt: b ? uzunTarih(b.date) : "Her iş günü akşamı, Türkçe", sag: "radar.ilyntlabs.com" });
}
