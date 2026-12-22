import type { Metadata } from "next";
import { Baslik } from "@/components/baslik";
import { CONTACT_EMAIL, LAB_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Gizlilik", description: "AI Ürün Radarı hangi bilgileri topluyor, ne için kullanıyor ve nasıl sildirebilirsiniz?", alternates: { canonical: "/gizlilik" } };

export default function Gizlilik() {
  const mail = (
    <a href={`mailto:${CONTACT_EMAIL}`} className="baglanti">
      {CONTACT_EMAIL}
    </a>
  );
  return (
    <>
      <Baslik>Gizlilik</Baslik>
      <div className="sayfa py-12 sm:py-16">
      <div className="yazi max-w-metin [&>h2:first-child]:mt-0">
        <p>Bülteni {LAB_NAME} yayımlıyor. Kısaca: yalnız formda yazdıklarınızı alıyoruz, bülteni göndermek için kullanıyoruz, kimseye satmıyoruz.</p>
        <h2>Hangi bilgileri alıyoruz?</h2>
        <p>Kayıt formundaki e-posta adresiniz. İsterseniz adınız, ilgi alanınız ve notunuz. Google Form üzerinden kaydolduysanız bülteni nereden duyduğunuz da kayıtlı olabilir. Bize e-posta gönderirseniz yazdıklarınız ve adresiniz bizde kalır.</p>
        <h2>Ne için kullanıyoruz?</h2>
        <p>E-posta adresinizi bülteni ve bültenle ilgili duyuruları göndermek için. İlgi alanı ve notları bülteni geliştirmek için. Haberleri hazırlayan yapay zekâ hizmetine abone bilgisi göndermiyoruz.</p>
        <h2>Nerede duruyor?</h2>
        <p>Kayıtlar Google E-Tablolar&apos;da duruyor, bülten Gmail altyapısıyla gönderiliyor. Site Vercel&apos;de barınıyor; Vercel siteyi sunmak ve kötüye kullanımı önlemek için IP adresi ve tarayıcı türü gibi teknik istek bilgilerini işler. Bu hizmetlerin sunucuları Türkiye dışında olabilir.</p>
        <h2>Çerezler</h2>
        <p>Bu site çerez, reklam ya da izleme kodu kullanmıyor.</p>
        <h2>Listeden çıkmak ve bilgilerinizi sildirmek</h2>
        <p>Bültenin altındaki &quot;listeden çıkın&quot; bağlantısını kullanın ya da {mail} adresine yazın. E-postayla gelen istekleri en geç 48 saat içinde işleriz. Listeden çıktığınızda size bir daha göndermemek için adresiniz &quot;çıktı&quot; olarak kayıtlı kalır; tamamen silinmesini isterseniz yazmanız yeterli.</p>
        <p>6698 sayılı KVKK kapsamında bilgilerinize erişmeyi, düzeltilmesini veya silinmesini de aynı adresten isteyebilirsiniz; 30 gün içinde yanıtlarız.</p>
        <p className="pt-4 text-base text-gri">Son güncelleme: 22 Aralık 2026</p>
      </div>
      </div>
    </>
  );
}
