"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { CONTACT_EMAIL, FORMS_URL, INTERESTS } from "@/lib/constants";

type Durum = "bos" | "gonderiliyor" | "tamam" | "gecersiz" | "sinir" | "hata";

/** Yalnız e-posta zorunlu. `satir`: bülten, arşiv ve sayfa sonlarında kullanılan tek satırlık hali. */
export function KayitAlani({ satir }: { satir?: boolean }) {
  const [durum, setDurum] = useState<Durum>("bos");
  const tamam = useRef<HTMLDivElement>(null);
  const eposta = useRef<HTMLInputElement>(null);
  const id = useId();

  async function gonder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (durum === "gonderiliyor") return;
    const f = new FormData(e.currentTarget);
    setDurum("gonderiliyor");
    try {
      const res = await fetch("/api/kayit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), name: f.get("name") ?? "", note: f.get("note") ?? "", website: f.get("website"), interests: f.getAll("interests") }),
      });
      if (res.ok) {
        setDurum("tamam");
        requestAnimationFrame(() => tamam.current?.focus());
        return;
      }
      setDurum(res.status === 422 ? "gecersiz" : res.status === 429 ? "sinir" : "hata");
      if (res.status === 422) eposta.current?.focus();
    } catch {
      setDurum("hata");
    }
  }

  if (durum === "tamam")
    return (
      <div ref={tamam} tabIndex={-1} role="status" className={satir ? "max-w-metin outline-none" : "rounded-lg bg-white p-6 outline-none sm:p-7"}>
        <p className="text-2xl font-extrabold tracking-tight">Kaydınızı aldık</p>
        <p className="mt-3">Kaydınızı onayladıktan sonraki ilk iş günü akşamı bülten gelen kutunuzda olur. Görünmezse spam klasörüne de bakın.</p>
        {!satir && (
          <p className="mt-3">
            O zamana kadar{" "}
            <Link href="/arsiv" className="baglanti">
              önceki bültenleri okuyabilirsiniz
            </Link>
            .
          </p>
        )}
      </div>
    );

  const hataId = `${id}-hata`;
  const alan = (
    <input ref={eposta} id={`${id}-e`} name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" placeholder="ad@ornek.com" aria-describedby={hataId} aria-invalid={durum === "gecersiz"} className="alan" />
  );
  const dugme = (
    <button type="submit" aria-disabled={durum === "gonderiliyor"} className={`dugme shrink-0 bg-murekkep text-white hover:bg-[#263a61] aria-disabled:cursor-wait aria-disabled:opacity-70 ${satir ? "" : "w-full"}`}>
      {durum === "gonderiliyor" ? "Kaydediliyor…" : "Ücretsiz kaydol"}
    </button>
  );
  const etiket = (
    <label htmlFor={`${id}-e`} className="mb-1.5 block text-base font-semibold">
      E-posta adresiniz
    </label>
  );
  return (
    <form onSubmit={gonder} className={`relative ${satir ? "max-w-xl" : "rounded-lg bg-white p-6 sm:p-7"}`}>
      {satir ? (
        <>
          {etiket}
          <div className="flex flex-col gap-3 sm:flex-row">
            {alan}
            {dugme}
          </div>
        </>
      ) : (
        <div className="grid gap-4">
          <h2 className="text-2xl">Bültene kaydolun</h2>
          <div>
            {etiket}
            {alan}
          </div>
          <details>
            <summary className="flex min-h-[44px] cursor-pointer items-center text-base font-semibold text-mavi underline decoration-mavi/40 underline-offset-4">Kendinizden bahsedin (isteğe bağlı)</summary>
            <label htmlFor={`${id}-a`} className="mb-1.5 mt-2 block text-base font-semibold">
              Adınız
            </label>
            <input id={`${id}-a`} name="name" maxLength={80} autoComplete="name" className="alan" />
            <fieldset className="mt-4">
              <legend className="text-base font-semibold">Neyle ilgileniyorsunuz?</legend>
              {INTERESTS.map((x) => (
                <label key={x} className="flex min-h-[44px] items-center gap-3 text-base">
                  <input type="checkbox" name="interests" value={x} className="h-5 w-5 accent-murekkep" />
                  {x}
                </label>
              ))}
            </fieldset>
            <label htmlFor={`${id}-n`} className="mb-1.5 mt-3 block text-base font-semibold">
              Eklemek istediğiniz bir şey
            </label>
            <textarea id={`${id}-n`} name="note" rows={3} maxLength={1000} className="alan" />
          </details>
          {dugme}
        </div>
      )}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div id={hataId} role="alert" className="mt-3 text-base font-semibold text-[#8c2317] empty:hidden">
        {durum === "gecersiz" && "E-posta adresinizi kontrol edip yeniden deneyin."}
        {durum === "sinir" && "Kısa sürede çok fazla deneme yapıldı. On dakika sonra yeniden deneyin."}
        {durum === "hata" && (
          <>
            Kayıt şu an alınamadı.{" "}
            <a href={FORMS_URL} className="underline underline-offset-4">
              Google Form ile kaydolun
            </a>{" "}
            ya da {CONTACT_EMAIL} adresine yazın.
          </>
        )}
      </div>
      <p className={`mt-3 text-[0.9375rem] leading-snug ${satir ? "" : "text-gri"}`}>
        Reklamsız. Tek tıkla çıkabilirsiniz.{" "}
        <Link href="/gizlilik" className="underline underline-offset-4">
          Bilgilerinizi nasıl kullanıyoruz?
        </Link>
      </p>
    </form>
  );
}
