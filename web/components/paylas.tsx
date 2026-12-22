"use client";

import { useState } from "react";

export function Paylas({ url, metin }: { url: string; metin: string }) {
  const [kopyalandi, setKopyalandi] = useState<"" | "tamam" | "hata">("");
  async function kopyala() {
    try {
      await navigator.clipboard.writeText(url);
      setKopyalandi("tamam");
    } catch {
      setKopyalandi("hata");
    }
  }
  const d = "dugme border-2 border-murekkep hover:bg-murekkep hover:text-white";
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${metin} ${url}`)}`} target="_blank" rel="noopener noreferrer" className={d}>
          WhatsApp&apos;ta gönder
          <span className="sr-only"> (yeni sekmede açılır)</span>
        </a>
        <button type="button" onClick={kopyala} className={d}>
          {kopyalandi === "tamam" ? "Bağlantı kopyalandı" : "Bağlantıyı kopyala"}
        </button>
      </div>
      <p role="status" className="mt-2 text-base [overflow-wrap:anywhere] empty:mt-0">
        {kopyalandi === "tamam" && <span className="sr-only">Bağlantı panoya kopyalandı.</span>}
        {kopyalandi === "hata" && `Kopyalanamadı. Bağlantı: ${url}`}
      </p>
    </div>
  );
}
