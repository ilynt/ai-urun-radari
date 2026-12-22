import Link from "next/link";

export default function Bulunamadi() {
  return (
    <div className="sayfa py-20 sm:py-28">
      <h1 className="baslik-1">Aradığınız sayfa bulunamadı</h1>
      <p className="mt-6 max-w-metin text-lg">
        Adres değişmiş ya da o gün bülten gönderilmemiş olabilir.{" "}
        <Link href="/arsiv" className="baglanti">
          Tüm bültenlere bakın
        </Link>
        .
      </p>
    </div>
  );
}
