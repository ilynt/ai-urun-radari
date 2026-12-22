import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";
import { getBultenler } from "@/lib/radar";

export const revalidate = 3600;
const x = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET() {
  const items = (await getBultenler())
    .slice(0, 30)
    .map((b) => {
      const url = `${SITE_URL}/bulten/${b.date}`;
      return `<item><title>${x(b.subject)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(`${b.date}T15:00:00Z`).toUTCString()}</pubDate><description>${x(b.summary)}</description></item>`;
    })
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>${x(SITE_DESCRIPTION)}</description><language>tr</language><atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
