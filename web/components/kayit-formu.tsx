import { KayitAlani } from "@/components/kayit-alani";
import { FORMS_URL } from "@/lib/constants";
import { isConfigured } from "@/lib/radar";

/** Bot bağlıysa sitedeki form, değilse aynı listeye yazan Google Form. */
export function KayitFormu({ satir }: { satir?: boolean }) {
  if (isConfigured()) return <KayitAlani satir={satir} />;
  return (
    <div className={satir ? "max-w-xl" : "rounded-lg bg-white p-6 sm:p-7"}>
      {!satir && <h2 className="mb-3 text-2xl">Bültene kaydolun</h2>}
      <p>Kayıt kısa bir Google Form ile yapılıyor. Reklamsız, istediğiniz zaman çıkabilirsiniz.</p>
      <a href={FORMS_URL} className={`dugme mt-5 bg-murekkep text-white hover:bg-[#263a61] ${satir ? "" : "w-full"}`}>
        Ücretsiz kaydol
      </a>
    </div>
  );
}
