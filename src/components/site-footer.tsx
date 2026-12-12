import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { KartbuddyMark } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-forest text-cream">
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-14 sm:px-6 md:pb-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <KartbuddyMark className="h-10 w-10" />
              <span className="font-display text-2xl font-semibold">
                Kartbuddy
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/70">
              Verified stock and freshness from your neighbourhood supermarket.
              Checked by people, timestamped, and never guessed.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-cream/15 px-3 py-1.5 text-xs text-cream/70">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
              Pilot store · FreshMart, Koramangala
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-cream/50">
              Shop with confidence
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
              <li>
                <Link className="hover:text-lime" href="/shop">
                  Browse the verified shelf
                </Link>
              </li>
              <li>
                <Link className="hover:text-lime" href="/#how-it-works">
                  How freshness checks work
                </Link>
              </li>
              <li>
                <Link className="hover:text-lime" href="/cart">
                  Your pickup basket
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-cream/50">
              Store
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-cream/75">
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>
                  FreshMart, 80 Feet Road
                  <br />
                  4th Block, Koramangala
                  <br />
                  Bengaluru 560034
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-lime" />
                <a className="hover:text-lime" href="tel:+918041238890">
                  +91 80 4123 8890
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-cream/10 pt-6 text-xs text-cream/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Kartbuddy. Built for neighbourhood stores.</p>
          <p>Freshness is a timestamp, not a tagline.</p>
        </div>
      </div>
    </footer>
  );
}
