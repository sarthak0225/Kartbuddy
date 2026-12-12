import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import {
  getCatalog,
  getCategories,
  getLatestWalks,
  getStore,
} from "@/db/queries";
import { getStockView } from "@/lib/stock";
import { cn, pluralize, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ShopSearchParams = {
  q?: string;
  category?: string;
  stock?: string;
};

function buildHref(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `/shop?${query}` : "/shop";
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const [store, params] = await Promise.all([getStore(), searchParams]);
  if (!store) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-3xl font-semibold">No store configured</h1>
        <p className="mt-3 text-sm text-muted">
          Run <code className="rounded bg-cream px-1.5 py-0.5">npm run db:setup</code>{" "}
          to seed the pilot store.
        </p>
      </div>
    );
  }

  const q = (params.q ?? "").trim();
  const categorySlug = params.category ?? "all";
  const stock = params.stock ?? "all";

  // One round trip for the whole page keeps mobile loads quick.
  const [categories, walks, catalog] = await Promise.all([
    getCategories(store.id),
    getLatestWalks(store.id),
    getCatalog(store.id, { q: q || undefined, category: categorySlug }),
  ]);

  let items = catalog;

  items = items.filter((item) => {
    const view = getStockView(item, {
      isFresh: item.categoryIsFresh,
      ttlHours: item.categoryTtlHours,
    });
    if (stock === "in") return view.tone === "in";
    if (stock === "low") return view.tone === "low";
    if (stock === "out") return view.tone === "out";
    return true;
  });

  const activeCategory = categories.find(
    (category) => category.slug === categorySlug,
  );
  const latestWalk = walks[0] ?? null;
  const totalItems = categories.reduce(
    (sum, category) => sum + category.itemCount,
    0,
  );
  const hasFilters = Boolean(q) || categorySlug !== "all" || stock !== "all";

  return (
    <>
      <section className="border-b border-line/70 bg-cream/50">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pb-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf">
            <span>{store.name}</span>
            <span className="text-line">/</span>
            <span>{store.locality}</span>
          </div>

          <div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                The verified shelf
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                {pluralize(totalItems, "item")} tracked across{" "}
                {pluralize(categories.length, "aisle")}. Every stock state
                carries the time a staff member last confirmed it.
                {latestWalk
                  ? ` Latest walk: ${timeAgo(latestWalk.checkedAt)}.`
                  : ""}
              </p>
            </div>

            <form
              action="/shop"
              className="flex w-full max-w-md items-center gap-2 rounded-full border border-line bg-cream p-1.5 shadow-soft"
            >
              {categorySlug !== "all" ? (
                <input type="hidden" name="category" value={categorySlug} />
              ) : null}
              {stock !== "all" ? (
                <input type="hidden" name="stock" value={stock} />
              ) : null}
              <Search className="ml-3 h-4 w-4 shrink-0 text-muted" />
              <input
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Search the shelf…"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted/70"
                aria-label="Search products"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
          <Link
            href={buildHref({ q, stock })}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
              categorySlug === "all"
                ? "border-forest bg-forest text-cream"
                : "border-line bg-cream text-muted hover:border-forest/30 hover:text-forest",
            )}
          >
            All aisles
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={buildHref({ q, stock, category: category.slug })}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                categorySlug === category.slug
                  ? "border-forest bg-forest text-cream"
                  : "border-line bg-cream text-muted hover:border-forest/30 hover:text-forest",
              )}
            >
              <span>{category.emoji}</span>
              {category.name}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px]",
                  categorySlug === category.slug
                    ? "bg-cream/15 text-cream"
                    : "bg-paper text-muted",
                )}
              >
                {category.itemCount}
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: "all", label: "All stock" },
              { value: "in", label: "In stock" },
              { value: "low", label: "Few left" },
              { value: "out", label: "Out of stock" },
            ].map((option) => (
              <Link
                key={option.value}
                href={buildHref({
                  q,
                  category: categorySlug === "all" ? undefined : categorySlug,
                  stock: option.value === "all" ? undefined : option.value,
                })}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  stock === option.value
                    ? "bg-forest/10 text-forest"
                    : "text-muted hover:bg-forest/5 hover:text-ink",
                )}
              >
                {option.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {pluralize(items.length, "result")}
            </span>
            {hasFilters ? (
              <Link
                href="/shop"
                className="font-semibold text-forest hover:underline"
              >
                Clear filters
              </Link>
            ) : null}
          </div>
        </div>

        {q ? (
          <p className="mt-5 text-sm text-muted">
            Results for{" "}
            <span className="font-semibold text-ink">“{q}”</span>
            {activeCategory ? ` in ${activeCategory.name}` : ""}
          </p>
        ) : activeCategory ? (
          <p className="mt-5 text-sm text-muted">
            Browsing <span className="font-semibold text-ink">{activeCategory.name}</span>
          </p>
        ) : null}

        {items.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <ProductCard key={item.storeProductId} item={item} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-4xl border border-dashed border-line bg-cream/60 px-6 py-16 text-center">
            <p className="text-4xl">🧺</p>
            <h2 className="mt-4 text-2xl font-semibold">
              Nothing matched that shelf check.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Try a shorter search, a different aisle, or clear the stock filter.
              We only show what the store actually tracks.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
            >
              Browse everything
            </Link>
          </div>
        )}

        <p className="mt-10 rounded-2xl border border-line/70 bg-cream/50 px-4 py-3 text-[11px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">How to read this:</span> “In
          stock” means a staff member confirmed the shelf within its freshness
          window. Once that window passes, the badge becomes “Check stock” — we
          never leave a green label up forever.
        </p>
      </section>
    </>
  );
}
