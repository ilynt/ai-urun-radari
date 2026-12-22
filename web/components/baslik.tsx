/** Sarı başlık alanı: ana sayfa dışındaki sayfaların girişi. */
export function Baslik({ children, ust, giris }: { children: React.ReactNode; ust?: React.ReactNode; giris?: React.ReactNode }) {
  return (
    <div className="bg-sari pb-10 pt-6 sm:pb-14 sm:pt-12">
      <div className="sayfa">
        {ust && <p className="mb-4 font-semibold">{ust}</p>}
        <h1 className="baslik-1 max-w-4xl">{children}</h1>
        {giris && <p className="mt-5 max-w-metin text-lg leading-relaxed sm:text-xl sm:leading-relaxed">{giris}</p>}
      </div>
    </div>
  );
}
