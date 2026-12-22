import { yayinZamani } from "@/lib/bicim";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
import { getBultenler } from "@/lib/radar";

export const revalidate = 3600;
export const maxDuration = 60;
const x = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET() {
  const bultenler = (await getBultenler()).slice(0, 30);
  const items = bultenler
    .map((b) => {
      const url = `${SITE_URL}/bulten/${b.date}`;
      return `<item><title>${x(b.subject)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(yayinZamani(b.date)).toUTCString()}</pubDate>${b.companies.map((c) => `<category>${x(c)}</category>`).join("")}<description>${x(b.summary)}</description></item>`;
    })
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>${x(SITE_DESCRIPTION)}</description><language>tr</language><atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
