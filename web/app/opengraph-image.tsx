import { ogGorseli, ogSize } from "@/lib/og";

export const alt = "AI Ürün Radarı: AI dünyasında bugün ne çıktı? Her iş günü akşamı, Türkçe.";
export const size = ogSize;
export const contentType = "image/png";

export default function OgImage() {
  return ogGorseli({ baslik: "AI dünyasında bugün ne çıktı?", alt: "Her iş günü akşamı e-postanızda. Türkçe ve ücretsiz.", sag: "radar.ilyntlabs.com" });
}
