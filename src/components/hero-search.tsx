import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

const popular = ["Tomatoes", "Milk", "Sourdough"];

export function HeroSearch() {
  return (
    <div>
      <form
        action="/shop"
        className="flex items-center gap-2 rounded-full border border-line bg-cream p-1.5 shadow-soft transition focus-within:border-forest/30 focus-within:ring-4 focus-within:ring-forest/5"
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
        <input
          name="q"
          type="search"
          placeholder="Search tomatoes, milk, sourdough…"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted/70"
          aria-label="Search the store"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-leaf sm:px-5"
        >
          <span className="hidden sm:inline">Check stock</span>
          <span className="sm:hidden">Go</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="font-medium">Popular</span>
        {popular.map((term) => (
          <Link
            key={term}
            href={`/shop?q=${encodeURIComponent(term)}`}
            className="rounded-full border border-line bg-cream/70 px-2.5 py-1 transition-colors hover:border-forest/30 hover:text-forest"
          >
            {term}
          </Link>
        ))}
      </div>
    </div>
  );
}
