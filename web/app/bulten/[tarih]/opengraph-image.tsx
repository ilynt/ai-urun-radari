import { notFound } from "next/navigation";
import { uzunTarih } from "@/lib/bicim";
import { ogGorseli, ogSize } from "@/lib/og";
import { getBultenler } from "@/lib/radar";

export const alt = "AI Ürün Radarı bülteni";
export const size = ogSize;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OgImage({ params }: { params: Promise<{ tarih: string }> }) {
  const { tarih } = await params;
  const b = (await getBultenler()).find((x) => x.date === tarih);
  if (!b) notFound();
  return ogGorseli({ baslik: b.subject, alt: uzunTarih(b.date), sag: "radar.ilyntlabs.com" });
}
