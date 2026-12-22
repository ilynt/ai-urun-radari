import type { Metadata } from "next";
import Link from "next/link";
import { Baslik } from "@/components/baslik";
import { BultenListesi } from "@/components/bulten-listesi";
import { KayitFormu } from "@/components/kayit-formu";
import { adresler, ayYil } from "@/lib/bicim";
import { getBultenler } from "@/lib/radar";

export const revalidate = 3600;
export const maxDuration = 60;
export const metadata: Metadata = { title: "Yapay zekâ bülteni arşivi", description: "OpenAI, Google, Anthropic, Meta ve diğerlerinin yeni yapay zekâ ürünleri: AI Ürün Radarı'nın gönderilmiş bütün bültenleri, günü gününe.", alternates: adresler("/arsiv") };

export default async function Arsiv() {
  const bultenler = await getBultenler();
  const aylar = [...new Set(bultenler.map((b) => ayYil(b.date)))];
  return (
    <>
      <Baslik giris="AI Ürün Radarı'nın her iş günü akşamı yayımladığı bütün bültenler, günü gününe.">Bülten arşivi</Baslik>
      <div className="sayfa pb-16 pt-2 sm:pb-24">
      {bultenler.length ? (
        aylar.map((ay) => (
          <section key={ay} className="mt-12" aria-label={ay}>
            <h2 className="mb-4 text-2xl first-letter:uppercase">{ay}</h2>
            <BultenListesi bultenler={bultenler.filter((b) => ayYil(b.date) === ay)} ozet />
          </section>
        ))
      ) : (
        <p className="mt-8 max-w-metin text-lg">
          Bültenler ilk gönderimden sonra burada listelenecek. O zamana kadar{" "}
          <Link href="/#son-bulten" className="baglanti">
            örnek bültene bakabilir
          </Link>{" "}
          ya da{" "}
          <Link href="/#kaydol" className="baglanti">
            kaydolabilirsiniz
          </Link>
          .
        </p>
      )}
        <section className="mt-16 rounded-lg bg-sis p-6 sm:p-9">
          <h2 className="mb-4 text-2xl">Her iş günü akşamı gelen kutunuzda olsun</h2>
          <KayitFormu satir />
        </section>
      </div>
    </>
  );
}
