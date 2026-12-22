import type { Metadata } from "next";
import { Baslik } from "@/components/baslik";
import { adresler } from "@/lib/bicim";
import { CONTACT_EMAIL, LAB_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Kullanım koşulları", description: "AI Ürün Radarı bülteninin kullanım koşulları.", alternates: adresler("/kullanim") };

export default function Kullanim() {
  return (
    <>
      <Baslik>Kullanım koşulları</Baslik>
      <div className="sayfa py-12 sm:py-16">
      <div className="yazi max-w-metin [&>h2:first-child]:mt-0">
        <h2>Hizmet</h2>
        <p>AI Ürün Radarı, yeni AI ürünlerini Türkçe özetleyen ücretsiz bir e-posta bültenidir. {LAB_NAME} tarafından yayımlanır.</p>
        <h2>Abonelik</h2>
        <p>Abonelik, kaydınız onaylandıktan sonra başlar. İstediğiniz zaman ücretsiz çıkabilirsiniz.</p>
        <h2>İçerik</h2>
        <p>Haberleri yapay zekâ seçip yazar. Doğruluğunu garanti etmiyoruz; içerik bilgilendirme amaçlıdır, yatırım ya da iş kararı için tek dayanak olmamalıdır. Ürün ve marka adları sahiplerine aittir, haberlerin aslı bağlantı verilen kaynaklardadır.</p>
        <h2>Sorumluluk</h2>
        <p>İçeriğin kullanımından doğabilecek doğrudan veya dolaylı zararlardan sorumlu değiliz.</p>
        <h2>Değişiklikler ve iletişim</h2>
        <p>
          Koşullar değişirse güncel hali bu sayfada yayımlanır. Sorularınız için{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="baglanti">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
        <p className="pt-4 text-base text-gri">Son güncelleme: 22 Aralık 2026</p>
      </div>
      </div>
    </>
  );
}
