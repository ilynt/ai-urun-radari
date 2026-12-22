import { ImageResponse } from "next/og";
import { Mark } from "@/lib/mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: 180, height: 180, background: "#ffc02e", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Mark size={126} />
    </div>,
    size,
  );
}
