import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <Link href="/" aria-label="Kartbuddy home">
        <Logo />
      </Link>

      <span className="mt-10 grid h-16 w-16 place-items-center rounded-full bg-lime/60 text-forest">
        <Compass className="h-8 w-8" strokeWidth={1.8} />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.22em] text-leaf">
        404 · Off the shelf
      </p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">
        This aisle doesn&apos;t exist.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The page you were looking for may have moved, or the link is wrong.
        The verified shelf is still right where you left it.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
        >
          Browse the shelf <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-5 py-3 text-sm font-semibold text-forest transition-colors hover:border-forest/30"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
