import Link from "next/link";
import { feedbackMail, LAB_NAME, LAB_URL } from "@/lib/constants";

export function Alt() {
  const l = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";
  return (
    <footer className="mt-auto bg-murekkep text-white">
      <div className="sayfa flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[#c3cddd]">
          AI Ürün Radarı bir{" "}
          <a href={LAB_URL} className="font-semibold text-white underline underline-offset-4">
            {LAB_NAME}
          </a>{" "}
          ürünüdür.
        </p>
        <nav aria-label="Alt menü" className="flex flex-wrap gap-x-6">
          <Link href="/arsiv" className={l}>
            Bültenler
          </Link>
          <Link href="/nasil-calisir" className={l}>
            Nasıl çalışır
          </Link>
          <a href="/rss.xml" className={l}>
            RSS
          </a>
          <a href={feedbackMail} className={l}>
            Bize yazın
          </a>
          <Link href="/gizlilik" className={l}>
            Gizlilik
          </Link>
          <Link href="/kullanim" className={l}>
            Kullanım koşulları
          </Link>
        </nav>
      </div>
    </footer>
  );
}
