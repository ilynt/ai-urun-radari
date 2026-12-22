import { ImageResponse } from "next/og";
import { Mark } from "./mark";

export const ogSize = { width: 1200, height: 630 };

async function font(weight: number) {
  const css = await fetch(`https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@${weight}`).then((r) => r.text());
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error("Yazı tipi alınamadı");
  return fetch(url).then((r) => r.arrayBuffer());
}

/** Paylaşım görseli. Yazı tipi alınamazsa görsel varsayılan yazı tipiyle yine üretilir. */
export async function ogGorseli({ baslik, alt, sag }: { baslik: string; alt: string; sag: string }) {
  const fonts = await Promise.all([font(800), font(500)])
    .then(([k, o]) => [
      { name: "S", data: k, weight: 800 as const },
      { name: "S", data: o, weight: 500 as const },
    ])
    .catch(() => undefined);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", background: "#ffc02e", color: "#14213a", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", fontFamily: fonts ? "S" : undefined }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 800 }}>
        <Mark size={52} />
        AI Ürün Radarı
      </div>
      <div style={{ display: "flex", fontSize: baslik.length > 60 ? 72 : baslik.length > 40 ? 86 : 104, lineHeight: 1.05, letterSpacing: "-0.035em", fontWeight: 800, maxWidth: 1000 }}>{baslik.slice(0, 120)}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 500 }}>
        <span>{alt}</span>
        <span>{sag}</span>
      </div>
    </div>,
    { ...ogSize, fonts },
  );
}
