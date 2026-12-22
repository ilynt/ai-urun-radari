import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { yayinZamani } from "@/lib/bicim";
import { getBultenler } from "@/lib/radar";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bultenler = await getBultenler();
  const son = bultenler[0] && yayinZamani(bultenler[0].date);
  return [
    { url: SITE_URL, lastModified: son },
    { url: `${SITE_URL}/arsiv`, lastModified: son },
    { url: `${SITE_URL}/nasil-calisir` },
    { url: `${SITE_URL}/gizlilik` },
    { url: `${SITE_URL}/kullanim` },
    ...bultenler.map((b) => ({ url: `${SITE_URL}/bulten/${b.date}`, lastModified: yayinZamani(b.date) })),
  ];
}
