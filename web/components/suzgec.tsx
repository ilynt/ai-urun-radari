"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Sayilar = { candidates: number; productNews: number; events: number; published: number };

/** O gün taranan her haber bir nokta. Aşamalar ilerledikçe elenenler küçülür, bültene girenler kalır. */
export function Suzgec({ sayilar, gun, kaynak }: { sayilar: Sayilar; gun: string; kaynak: number }) {
  const { candidates, productNews, events, published } = sayilar;
  const [asama, setAsama] = useState(3);
  const [elleSecildi, setElleSecildi] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const elle = useRef(false);

  const noktalar = useMemo(() => {
    const seviye: number[] = Array.from({ length: candidates }, (_, i) => (i < published ? 3 : i < events ? 2 : i < productNews ? 1 : 0));
    // Sabit tohumlu karıştırma: sunucu ve tarayıcı aynı dizilimi üretir.
    let t = candidates * 7919 + published;
    for (let i = seviye.length - 1; i > 0; i--) {
      t = (t * 48271) % 2147483647;
      const j = t % (i + 1);
      [seviye[i], seviye[j]] = [seviye[j], seviye[i]];
    }
    return seviye;
  }, [candidates, productNews, events, published]);

  useEffect(() => {
    const el = kutu.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const saat: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      ([g]) => {
        if (!g.isIntersecting) return;
        io.disconnect();
        if (elle.current) return;
        setAsama(0);
        [1, 2, 3].forEach((n) => saat.push(setTimeout(() => !elle.current && setAsama(n), 500 + n * 950)));
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      saat.forEach(clearTimeout);
    };
  }, []);

  const asamalar = [
    { sayi: candidates, ad: "taranan haber", not: `${kaynak} kaynaktan toplandı.` },
    { sayi: productNews, ad: "ürün haberi", not: "Rehberler, söylentiler, yatırım ve araştırma haberleri elendi." },
    { sayi: events, ad: "ayrı gelişme", not: "Aynı olayı anlatan haberler birleştirildi, etkisi düşük kalanlar elendi." },
    { sayi: published, ad: "bültende", not: "En önemlileri seçildi, kaynağı okunarak Türkçe yazıldı." },
  ];

  return (
    <section aria-labelledby="suzgec-baslik" className="mt-4 lg:mt-0">
      <h2 id="suzgec-baslik" className="text-xl sm:text-2xl">
        {gun}: {candidates} haberden {published} gelişme seçildi
      </h2>
      <div ref={kutu} aria-hidden="true" className="mt-7 grid justify-between gap-y-2 [grid-template-columns:repeat(auto-fill,18px)] sm:gap-y-3 sm:[grid-template-columns:repeat(auto-fill,28px)]">
        {noktalar.map((s, i) => (
          <span key={i} className="nokta m-auto" style={{ "--g": (i * 37) % 260 } as React.CSSProperties} data-elendi={s < asama} data-secildi={asama === 3 && s === 3} />
        ))}
      </div>
      <div role="group" aria-label="Eleme aşamaları" className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {asamalar.map((a, i) => (
          <button
            key={a.ad}
            type="button"
            aria-pressed={asama === i}
            onClick={() => {
              elle.current = true;
              setElleSecildi(true);
              setAsama(i);
            }}
            className={`rounded-md border-2 border-murekkep px-3 py-2 text-left transition-colors ${asama === i ? "bg-murekkep text-white" : "hover:bg-murekkep/10"}`}
          >
            <span className="block text-2xl font-extrabold tabular-nums tracking-tight">{a.sayi}</span>{" "}
            <span className="block text-base font-semibold leading-snug">{a.ad}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-[4.8em] sm:min-h-[3.2em]">{asamalar[asama].not}</p>
      {/* Kendiliğinden oynayan geçiş okunmaz; yalnız kullanıcı aşama seçince duyurulur. */}
      <p className="sr-only" aria-live="polite">
        {elleSecildi ? `${asamalar[asama].sayi} ${asamalar[asama].ad}. ${asamalar[asama].not}` : ""}
      </p>
    </section>
  );
}
