import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "AI Radarı",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#ffc02e",
    theme_color: "#ffc02e",
    lang: "tr",
    icons: [
      { src: "/simge/192", sizes: "192x192", type: "image/png" },
      { src: "/simge/512", sizes: "512x512", type: "image/png" },
      { src: "/simge/512-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
