import { capa, ERISIM, guvenliLink, KONULAR } from "@/lib/bicim";
import type { Bulten, Haber } from "@/lib/radar";

function Rozet({ erisim }: { erisim: string }) {
  // Çoğu haber zaten kullanıma açıktır; yalnız istisnalar işaretlenir.
  const e = erisim === "ga" ? undefined : ERISIM[erisim];
  return e ? <span className={`whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${e.renk}`}>{e.ad}</span> : null;
}

export function HaberMetni({ h, buyuk }: { h: Haber; buyuk?: boolean }) {
  const href = guvenliLink(h.link);
  const [, ad, ek] = (h.source || "Habere git").match(/^(.*?)(?: (\+\d+ kaynak))?$/) ?? [];
  return (
    <article id={capa(`${h.company} ${h.title}`)} className="scroll-mt-6">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
        <strong>{h.company}</strong>
        <Rozet erisim={h.access} />
      </p>
      <h3 className={buyuk ? "baslik-2 mt-2" : "mt-1.5 text-[1.375rem] leading-snug"}>{h.title}</h3>
      {h.summary && <p className={`mt-2.5 max-w-metin ${buyuk ? "text-lg" : ""}`}>{h.summary}</p>}
      {h.why && (
        <p className="mt-2.5 max-w-metin">
          <strong>Neden önemli:</strong> {h.why}
        </p>
      )}
      <p className="mt-3 text-base text-gri">
        <span className="mr-4">
          Kaynak:{" "}
          {href ? (
            <a href={href} rel="noopener noreferrer" target="_blank" className="baglanti">
              {ad}
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
          ) : (
            ad
          )}
          {ek && ` ${ek}`}
        </span>
        <span>Etki {h.score}/100</span>
      </p>
    </article>
  );
}

export function BultenGovde({ bulten }: { bulten: Bulten }) {
  const [ilk, ...diger] = bulten.items;
  const kisa = diger.filter((h) => h.brief);
  const tam = diger.filter((h) => !h.brief);
  const bilinen = KONULAR.map((k) => k[0]);
  const gruplar = KONULAR.map(([id, ad]) => ({ ad, haberler: tam.filter((h) => (bilinen.includes(h.topic) ? h.topic : "other") === id) }))
    .filter((g) => g.haberler.length)
    .sort((a, b) => b.haberler[0].score - a.haberler[0].score);
  const sira = "grid gap-x-10 gap-y-5 border-t-2 border-murekkep pt-5 md:grid-cols-[13rem_1fr] [&>h2]:md:sticky [&>h2]:md:top-5 [&>h2]:self-start";
  return (
    <div className="space-y-14">
      {ilk && (
        <section className={sira}>
          <h2 className="text-xl">Öne çıkan</h2>
          <HaberMetni h={ilk} buyuk />
        </section>
      )}
      {gruplar.map((g) => (
        <section key={g.ad} className={sira}>
          <h2 className="text-xl">{g.ad}</h2>
          <div className="space-y-8 [&>*+*]:border-t [&>*+*]:border-cizgi [&>*+*]:pt-8">
            {g.haberler.map((h) => (
              <HaberMetni key={h.link + h.title} h={h} />
            ))}
          </div>
        </section>
      ))}
      {kisa.length > 0 && (
        <section className={sira}>
          <h2 className="text-xl">Kısa kısa</h2>
          <ul className="space-y-3">
            {kisa.map((h) => (
              <li key={h.link + h.title}>
                {!h.title.startsWith(h.company) && <strong>{h.company}: </strong>}
                {guvenliLink(h.link) ? (
                  <a href={guvenliLink(h.link)} rel="noopener noreferrer" target="_blank" className="baglanti">
                    {h.title}
                    <span className="sr-only"> (yeni sekmede açılır)</span>
                  </a>
                ) : (
                  h.title
                )}{" "}
                <span className="text-base text-gri">Kaynak: {h.source}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {bulten.trends.length > 0 && (
        <section className={sira}>
          <h2 className="text-xl">Ortak eğilim</h2>
          <div className="max-w-metin space-y-3">
            {bulten.trends.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </section>
      )}
      {bulten.tip && (
        <section className={sira}>
          <h2 className="text-xl">Bugün deneyin</h2>
          <p className="max-w-metin">{bulten.tip}</p>
        </section>
      )}
    </div>
  );
}
