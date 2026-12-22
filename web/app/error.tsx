"use client";

export default function Hata({ reset }: { reset: () => void }) {
  return (
    <div className="sayfa py-20 sm:py-28">
      <h1 className="baslik-1">Bülten şu an yüklenemedi</h1>
      <p className="mt-6 text-lg">Bülten arşivine ulaşılamadı. Birkaç saniye sonra yeniden deneyin.</p>
      <button type="button" onClick={reset} className="dugme mt-8 bg-murekkep text-white hover:bg-[#263a61]">
        Yeniden dene
      </button>
    </div>
  );
}
