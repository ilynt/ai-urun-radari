"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "@/lib/mark";

export function Ust() {
  const yol = usePathname();
  const l = "inline-flex min-h-[44px] items-center decoration-2 underline-offset-[6px] hover:underline aria-[current=page]:underline";
  return (
    <header className="bg-sari">
      <div className="sayfa flex items-center justify-between gap-2 py-3 sm:gap-3 sm:py-4">
        <Link href="/" aria-label="AI Ürün Radarı ana sayfa" className="flex min-h-[44px] min-w-[44px] items-center gap-2 whitespace-nowrap text-base font-extrabold leading-none tracking-tight sm:text-lg">
          <span aria-hidden="true">
            <Mark size={30} />
          </span>
          <span className="max-[359px]:hidden">AI Ürün Radarı</span>
        </Link>
        <nav aria-label="Ana menü" className="flex items-center gap-3 whitespace-nowrap text-[0.9375rem] font-semibold sm:gap-7 sm:text-base">
          <Link href="/arsiv" className={l} aria-current={yol === "/arsiv" || yol.startsWith("/bulten") ? "page" : undefined}>
            Bültenler
          </Link>
          <Link href="/nasil-calisir" className={`${l} max-sm:hidden`} aria-current={yol === "/nasil-calisir" ? "page" : undefined}>
            Nasıl çalışır
          </Link>
          {/* Düz bağlantı: ana sayfadayken de tarayıcı alana kayar ve odağı oraya taşır. */}
          <a href="/#kaydol" className="inline-flex min-h-[44px] items-center rounded-md bg-murekkep px-3.5 font-bold sm:px-4 text-white hover:bg-[#263a61]">
            Kaydol
          </a>
        </nav>
      </div>
    </header>
  );
}
