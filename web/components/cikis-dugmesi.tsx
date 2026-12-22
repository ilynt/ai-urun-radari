"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CONTACT_EMAIL } from "@/lib/constants";

export function CikisDugmesi({ kod }: { kod: string }) {
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "gecersiz" | "hata">(/^[\w-]{43}$/.test(kod) ? "bos" : "gecersiz");
  const sonuc = useRef<HTMLDivElement>(null);
  async function cik() {
    if (durum === "gonderiliyor") return;
    setDurum("gonderiliyor");
    try {
      const res = await fetch("/api/cik", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: kod }) });
      setDurum(res.ok ? "tamam" : res.status === 422 ? "gecersiz" : "hata");
      if (res.ok || res.status === 422) requestAnimationFrame(() => sonuc.current?.focus()); // düğme kalkınca odak kaybolmasın
    } catch {
      setDurum("hata");
    }
  }
  const mail = (
    <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("AI Ürün Radarı: listeden çıkar")}`} className="baglanti">
      {CONTACT_EMAIL}
    </a>
  );
  return (
    <div ref={sonuc} tabIndex={-1} className="mt-6 max-w-metin text-lg outline-none">
      {durum === "tamam" ? (
        <>
          <p>Listeden çıktınız, artık bülten göndermeyeceğiz. Okuduğunuz için teşekkür ederiz.</p>
          <p className="mt-4">
            Yanlışlıkla çıktıysanız{" "}
            <Link href="/#kaydol" className="baglanti">
              yeniden kaydolabilirsiniz
            </Link>
            .
          </p>
        </>
      ) : durum === "gecersiz" ? (
        <p>Bu çıkış bağlantısı eksik ya da geçersiz. Son gelen bültendeki bağlantıyı deneyin veya {mail} adresine yazın, sizi listeden çıkaralım.</p>
      ) : (
        <>
          <p>Listeden çıkmak için aşağıdaki düğmeye basın. Bağlantı, bülteni alan adrese özeldir. Bülten size bir arkadaşınızdan iletildiyse bu düğme onu listeden çıkarır.</p>
          <button type="button" onClick={cik} aria-disabled={durum === "gonderiliyor"} className="dugme mt-6 bg-murekkep text-white hover:bg-[#263a61] aria-disabled:cursor-wait aria-disabled:opacity-70">
            {durum === "gonderiliyor" ? "Çıkarılıyor…" : "Bülteni almayı bırak"}
          </button>
          {durum === "hata" && <p role="alert" className="mt-4 font-semibold text-[#96281b]">Şu an işlenemedi. Biraz sonra yeniden deneyin ya da {mail} adresine yazın.</p>}
        </>
      )}
    </div>
  );
}
