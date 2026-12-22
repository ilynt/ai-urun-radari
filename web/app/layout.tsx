import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Alt } from "@/components/alt";
import { JsonLd } from "@/components/json-ld";
import { Ust } from "@/components/ust";
import { CONTACT_EMAIL, LAB_NAME, LAB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/constants";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Bilal Abiç", url: LAB_URL }],
  publisher: LAB_NAME,
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: SITE_NAME }] } },
  openGraph: { type: "website", locale: "tr_TR", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffc02e", colorScheme: "light" };

const kurulus = {
  "@graph": [
    { "@type": "Organization", "@id": `${LAB_URL}/#organization`, name: LAB_NAME, alternateName: ["Sinyra Labs", "Sinyra"], url: LAB_URL, email: CONTACT_EMAIL, founder: { "@type": "Person", name: "Bilal Abiç" } },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, description: SITE_DESCRIPTION, url: SITE_URL, inLanguage: "tr", publisher: { "@id": `${LAB_URL}/#organization` } },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={schibsted.variable}>
      <body className="flex min-h-dvh flex-col">
        <a href="#icerik" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-white focus:p-3">
          İçeriğe geç
        </a>
        <JsonLd data={kurulus} />
        <Ust />
        <main id="icerik" className="-mt-px">{children}</main>
        <Alt />
      </body>
    </html>
  );
}
