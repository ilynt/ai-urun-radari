import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Baslik } from "@/components/baslik";
import { BultenGovde } from "@/components/bulten-govde";
import { JsonLd } from "@/components/json-ld";
import { KayitFormu } from "@/components/kayit-formu";
import { Paylas } from "@/components/paylas";
import { adresler, kirp, kisaTarih, tarihYil, uzunTarih, yayinZamani } from "@/lib/bicim";
import { LAB_URL, SITE_NAME, SITE_URL } from "@/lib/constants";
import { getBulten, getBultenler } from "@/lib/radar";

export const revalidate = 3600;
export const maxDuration = 60;
type Props = { params: Promise<{ tarih: string }> };
export async function generateStaticParams() {
  return (await getBultenler()).slice(0, 10).map((b) => ({ tarih: b.date }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tarih } = await params;
  const b = await getBulten(tarih);
  if (!b) return { title: "Bülten bulunamadı" };
  const title = `${b.subject} (${tarihYil(b.date)})`;
  return { title: { absolute: title }, description: kirp(b.summary), alternates: adresler(`/bulten/${b.date}`), openGraph: { type: "article", locale: "tr_TR", siteName: SITE_NAME, title, description: b.summary, publishedTime: yayinZamani(b.date) } };
}

export default async function BultenSayfasi({ params }: Props) {
  const { tarih } = await params;
  const [b, liste] = await Promise.all([getBulten(tarih), getBultenler()]);
  if (!b) notFound();
  const i = liste.findIndex((x) => x.date === b.date);
  const yeni = i > 0 ? liste[i - 1] : undefined;
  const eski = i >= 0 ? liste[i + 1] : undefined;
  const url = `${SITE_URL}/bulten/${b.date}`;
  return (
    <>
      <JsonLd data={{ "@type": "NewsArticle", headline: b.subject, description: b.summary, datePublished: yayinZamani(b.date), inLanguage: "tr", url, mainEntityOfPage: url, image: `${url}/opengraph-image`, isPartOf: { "@id": `${SITE_URL}/#website` }, author: { "@id": `${LAB_URL}/#organization` }, publisher: { "@id": `${LAB_URL}/#organization` } }} />
      <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Bültenler", item: `${SITE_URL}/arsiv` }, { "@type": "ListItem", position: 2, name: tarihYil(b.date), item: url }] }} />
      <article>
      <Baslik
        ust={
          <>
            <time dateTime={b.date}>{uzunTarih(b.date)}</time>, {b.items.length} gelişme, {b.minutes} dakika okuma
          </>
        }
        giris={b.summary}
      >
        {b.subject}
      </Baslik>
      <div className="sayfa pt-12 sm:pt-16">
        <BultenGovde bulten={b} />
        <p className="mt-12 max-w-metin text-base text-gri">
          {b.counts.candidates > 0 && `Bu bülten için ${b.counts.sources} kaynaktan ${b.counts.candidates} haber tarandı. `}Haberleri yapay zekâ seçip yazar ve kaynağıyla karşılaştırır, yine de hata olabilir. Önemli kararlardan önce kaynağı kontrol edin. Etki puanı tahminidir.{" "}
          <Link href="/nasil-calisir" className="baglanti">
            Nasıl seçip yazdığımızı okuyun
          </Link>
          .
        </p>
      </div>
      </article>
      <div className="sayfa pb-12 sm:pb-16">
        <aside aria-label="Kayıt ve paylaşım" className="mt-14 grid gap-8 rounded-lg bg-sis p-6 sm:p-9 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-2xl">Her iş günü akşamı gelen kutunuzda olsun</h2>
            <KayitFormu satir />
          </div>
          <div>
            <h2 className="text-2xl">Bu bülteni paylaşın</h2>
            <p className="mb-5 mt-2 text-gri">İşine yarayacak bir arkadaşınıza gönderin.</p>
            <Paylas url={url} mesaj={`*${b.subject}*\n\nAI Ürün Radarı'nın ${kisaTarih(b.date)} bülteninde ${b.items.length} yeni gelişme var. Ne değiştiğini ve neden önemli olduğunu Türkçe okuyabilirsin:\n${url}`} />
          </div>
        </aside>
        {(eski || yeni) && <nav aria-label="Diğer günler" className="mt-12 grid gap-6 border-t border-cizgi pt-6 sm:grid-cols-2">
          {[
            { x: eski, ad: "Önceki bülten" },
            { x: yeni, ad: "Sonraki bülten" },
          ].map(
            ({ x, ad }) =>
              x && (
                <Link key={ad} href={`/bulten/${x.date}`} className={`group block py-2 ${x === yeni ? "sm:col-start-2 sm:text-right" : ""}`}>
                  <span className="text-base text-gri">
                    {ad}, {kisaTarih(x.date)}
                  </span>
                  <span className="mt-0.5 block text-xl font-extrabold leading-snug tracking-tight decoration-2 underline-offset-4 group-hover:underline">{x.subject}</span>
                </Link>
              ),
          )}
        </nav>}
      </div>
    </>
  );
}
