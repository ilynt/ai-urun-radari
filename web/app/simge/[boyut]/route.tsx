import { ImageResponse } from "next/og";
import { Mark } from "@/lib/mark";

// Ana ekrana eklenen simgeler. "maskable": Android daire biçiminde kırptığında noktalar kesilmez.
const BOYUT: Record<string, [number, number]> = { "192": [192, 136], "512": [512, 364], "512-maskable": [512, 300] };
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(BOYUT).map((boyut) => ({ boyut }));

export async function GET(_: Request, { params }: { params: Promise<{ boyut: string }> }) {
  const [w, m] = BOYUT[(await params).boyut];
  return new ImageResponse(
    <div style={{ width: w, height: w, background: "#ffc02e", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Mark size={m} />
    </div>,
    { width: w, height: w },
  );
}
