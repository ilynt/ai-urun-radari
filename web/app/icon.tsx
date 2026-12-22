import { ImageResponse } from "next/og";
import { Mark } from "@/lib/mark";

export const size = { width: 48, height: 48 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: 48, height: 48, borderRadius: 10, background: "#ffc02e", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Mark size={40} kucuk />
    </div>,
    size,
  );
}
