import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { getBultenler } from "@/lib/radar";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bultenler = await getBultenler();
  const son = bultenler[0]?.date;
  return [
    { url: SITE_URL, lastModified: son, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/arsiv`, lastModified: son, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/nasil-calisir`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/gizlilik`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/kullanim`, changeFrequency: "yearly", priority: 0.2 },
    ...bultenler.map((b) => ({ url: `${SITE_URL}/bulten/${b.date}`, lastModified: b.date, priority: 0.7 })),
  ];
}
