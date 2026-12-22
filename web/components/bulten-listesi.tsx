import Link from "next/link";
import { gunAdi, kisaTarih } from "@/lib/bicim";
import type { BultenOzeti } from "@/lib/radar";

export function BultenListesi({ bultenler, ozet }: { bultenler: BultenOzeti[]; ozet?: boolean }) {
  return (
    <ul className="isolate border-t border-cizgi">
      {bultenler.map((b) => (
        <li key={b.date} className="group relative grid gap-x-10 gap-y-1 border-b border-cizgi py-5 before:absolute before:-inset-x-4 before:inset-y-0 before:-z-10 before:rounded-md hover:before:bg-sis has-[:focus-visible]:before:bg-sis sm:grid-cols-[11rem_1fr]">
          <p className="text-base text-gri">
            <time dateTime={b.date} className="font-semibold text-murekkep">
              {kisaTarih(b.date)}
            </time>{" "}
            {gunAdi(b.date)}
          </p>
          <div>
            <h3 className="text-xl leading-snug">
              <Link href={`/bulten/${b.date}`} prefetch={false} className="decoration-2 underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                {b.subject}
              </Link>
            </h3>
            {ozet && <p className="mt-1.5 max-w-metin">{b.summary}</p>}
            <p className="mt-1 text-base text-gri">
              {b.count} gelişme: {b.companies.join(", ")}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
