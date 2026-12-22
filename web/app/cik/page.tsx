import type { Metadata } from "next";
import { Baslik } from "@/components/baslik";
import { CikisDugmesi } from "@/components/cikis-dugmesi";

export const metadata: Metadata = { title: "Listeden çıkın", robots: { index: false, follow: false } };

// Bağlantıyı açmak tek başına kimseyi çıkarmaz: e-posta tarayıcıları bağlantıları kendiliğinden açabiliyor.
export default async function Cik({ searchParams }: { searchParams: Promise<{ k?: string | string[] }> }) {
  const { k } = await searchParams;
  return (
    <>
      <Baslik>Listeden çıkın</Baslik>
      <div className="sayfa pb-20 pt-6">
      <CikisDugmesi kod={typeof k === "string" ? k : ""} />
      </div>
    </>
  );
}
