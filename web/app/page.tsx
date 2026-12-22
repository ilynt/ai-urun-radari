import type { Metadata } from "next";
import Link from "next/link";
import { HaberMetni } from "@/components/bulten-govde";
import { BultenListesi } from "@/components/bulten-listesi";
import { JsonLd } from "@/components/json-ld";
import { KayitFormu } from "@/components/kayit-formu";
import { Paylas } from "@/components/paylas";
import { Suzgec } from "@/components/suzgec";
import { adresler, kisaTarih, uzunTarih } from "@/lib/bicim";
import { feedbackMail, SITE_URL, SOURCE_COUNT } from "@/lib/constants";
import { denemeSayisi } from "@/lib/deneme-sayisi";
import { getBulten, getBultenler } from "@/lib/radar";
import { SSS } from "@/lib/sss";

export const revalidate = 3600;
export const maxDuration = 60;
export const metadata: Metadata = { alternates: adresler("/") };

const GIRER = ["Yeni model, ürün ve sürümler", "Var olan ürünlere gelen yeni özellikler", "Fiyat, sınır ve erişim değişiklikleri", "Kullanımdan kaldırılan modeller ve ürünler"];
const GIRMEZ = ["Yatırım ve satın alma haberleri", "Söylentiler ve tahminler", "“Nasıl yapılır” rehberleri, müşteri hikâyeleri", "Son 45 günde gönderdiğimiz gelişmeler"];

export default async function AnaSayfa() {
  const bultenler = await getBultenler();
  const son = bultenler[0] ? await getBulten(bultenler[0].date) : null;
  const bulten = son ?? denemeSayisi;
  const eskiler = bultenler.slice(1, 6);
  return (
    <>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: SSS.map((x) => ({ "@type": "Question", name: x.s, acceptedAnswer: { "@type": "Answer", text: x.c } })) }} />

      <div className="bg-sari pb-12 pt-8 sm:pb-16 sm:pt-14">
        <div className="sayfa">
          <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[1fr_25rem] lg:grid-rows-[auto_1fr] lg:gap-y-14">
            <div>
              <h1 className="baslik-1">AI dünyasında bugün ne çıktı?</h1>
              <p className="mt-5 max-w-[34rem] text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
                AI Ürün Radarı; OpenAI, Google, Anthropic, Meta ve diğerlerinin yeni yapay zekâ ürünlerini her iş günü akşamı Türkçe özetleyen ücretsiz bir e-posta bülteni. Neyin değiştiğini, neden önemli olduğunu ve kimlerin kullanabildiğini birkaç dakikada okuyun.
              </p>
            </div>
            <div id="kaydol" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <KayitFormu />
            </div>
            <Suzgec sayilar={bulten.counts} gun={kisaTarih(bulten.date)} kaynak={bulten.counts.sources} />
          </div>
        </div>
      </div>

      <section className="sayfa py-16 sm:py-24" aria-labelledby="son-bulten">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[17rem_1fr]">
          <div>
            <h2 id="son-bulten" className="baslik-2">
              {son ? "Son bülten" : "Bültenden bir örnek"}
            </h2>
            <p className="mt-3 text-gri">
              <time dateTime={bulten.date}>{uzunTarih(bulten.date)}</time>
              {!son && ", deneme sayısı"}
            </p>
            <p className="mt-5">{bulten.summary}</p>
          </div>
          <div className="space-y-10">
            {bulten.items
              .filter((h) => !h.brief)
              .slice(0, 3)
              .map((h, i) => (
                <div key={h.link + h.title} className={i ? "border-t border-cizgi pt-9" : ""}>
                  <HaberMetni h={h} buyuk={i === 0} />
                </div>
              ))}
            {son && (
              <Link href={`/bulten/${son.date}`} className="dugme bg-murekkep text-white hover:bg-[#263a61]">
                Bültenin tamamını oku ({bulten.items.length} gelişme)
              </Link>
            )}
          </div>
        </div>
      </section>

      {eskiler.length > 0 && (
        <section className="sayfa pb-16 sm:pb-24" aria-labelledby="onceki">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="onceki" className="baslik-2">
              Önceki günler
            </h2>
            <Link href="/arsiv" className="baglanti">
              Tüm bültenler
            </Link>
          </div>
          <BultenListesi bultenler={eskiler} />
        </section>
      )}

      <section className="bg-sis py-16 sm:py-24" aria-labelledby="secim">
        <div className="sayfa">
          <h2 id="secim" className="baslik-2">
            Bültene ne girer, ne girmez?
          </h2>
          <div className="mt-8 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {[
              { b: "Girer", l: GIRER, n: "h-3.5 w-3.5 bg-murekkep" },
              { b: "Girmez", l: GIRMEZ, n: "h-1.5 w-1.5 bg-murekkep/50" },
            ].map((x) => (
              <div key={x.b}>
                <h3 className="text-xl">{x.b}</h3>
                <ul className="mt-3">
                  {x.l.map((m) => (
                    <li key={m} className="flex items-center gap-3 border-t border-cizgi py-3">
                      <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">
                        <span className={`rounded-full ${x.n}`} />
                      </span>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-10 max-w-metin">
            Haberler {SOURCE_COUNT} kaynaktan toplanıyor.{" "}
            <Link href="/nasil-calisir" className="baglanti">
              Nasıl seçip yazdığımızı okuyun
            </Link>
            . Bir hata gördüyseniz ya da eklenmesini istediğiniz bir özellik varsa{" "}
            <a href={feedbackMail} className="baglanti">
              bize yazın
            </a>
            ; bülteni okurlarımızın yazdıklarıyla geliştiriyoruz.
          </p>
        </div>
      </section>

      <section className="sayfa grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[17rem_1fr]" aria-labelledby="sss">
        <h2 id="sss" className="baslik-2">
          Sık sorulanlar
        </h2>
        <div className="max-w-metin border-t border-cizgi">
          {SSS.map((x) => (
            <details key={x.s} className="group border-b border-cizgi">
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {x.s}
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none">
                  <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="pb-5 text-gri">{x.c}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="oner" className="bg-sari py-16 sm:py-20" aria-labelledby="son-kayit">
        <div className="sayfa grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <div>
            <h2 id="son-kayit" className="baslik-2 mb-5">
              Her iş günü akşamı gelen kutunuzda olsun
            </h2>
            <KayitFormu satir />
          </div>
          <div>
            <h2 className="baslik-2">Zaten okuyor musunuz?</h2>
            <p className="mb-5 mt-3 max-w-md">AI haberlerini takip eden bir arkadaşınıza da önerin, her gün onlarca siteye tek tek bakmasın.</p>
            <Paylas
              url={SITE_URL}
              mesaj={`Selam, *AI Ürün Radarı* diye bir bülten var, hoşuna gidebilir.\n\nHer iş günü akşamı yeni çıkan yapay zekâ ürünlerini Türkçe anlatıyor: ne çıktı, neden önemli, kimler kullanabiliyor. Birkaç dakikada okunuyor, ücretsiz ve reklamsız.\n\nBuradan kaydolabilirsin:\n${SITE_URL}`}
            />
          </div>
        </div>
      </section>
    </>
  );
}
