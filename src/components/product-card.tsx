import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { CatalogItem } from "@/db/queries";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { StockBadge } from "@/components/stock-badge";
import { toCartItem } from "@/lib/cart";
import { getStockView, tintFor } from "@/lib/stock";
import { cn, formatINR } from "@/lib/utils";

export function ProductCard({ item }: { item: CatalogItem }) {
  const tint = tintFor(item.categoryTint);
  const view = getStockView(item, {
    isFresh: item.categoryIsFresh,
    ttlHours: item.categoryTtlHours,
  });
  const discount =
    item.mrpPaise && item.mrpPaise > item.pricePaise
      ? Math.round((1 - item.pricePaise / item.mrpPaise) * 100)
      : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-cream shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link
        href={`/shop/${item.slug}`}
        className="block"
        aria-label={`View ${item.name}`}
      >
        <div
          className={cn(
            "relative grid aspect-[5/4] place-items-center overflow-hidden",
            tint.tile,
          )}
        >
          <div className="absolute inset-0 opacity-40 paper-dots" />
          <span className="relative text-6xl drop-shadow-sm transition-transform duration-500 group-hover:scale-110 sm:text-7xl">
            {item.emoji}
          </span>
          <span className="absolute left-3 top-3">
            <StockBadge
              item={item}
              isFresh={item.categoryIsFresh}
              ttlHours={item.categoryTtlHours}
            />
          </span>
          {discount ? (
            <span className="absolute right-3 top-3 rounded-full bg-forest px-2 py-1 text-[10px] font-bold text-lime">
              {discount}% off
            </span>
          ) : null}
          {view.tone === "out" ? (
            <div className="absolute inset-0 bg-cream/50" />
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/shop/${item.slug}`} className="flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            {item.categoryName}
          </p>
          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-forest">
            {item.name}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {item.unitLabel} · Aisle {item.aisle}
          </p>
        </Link>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-semibold">
                {formatINR(item.pricePaise)}
              </span>
              {item.mrpPaise ? (
                <span className="text-[11px] text-muted line-through">
                  {formatINR(item.mrpPaise)}
                </span>
              ) : null}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[10px] leading-tight text-muted">
              <ShieldCheck className="h-3 w-3 shrink-0 text-leaf" />
              {view.detail}
            </p>
          </div>
          {view.tone === "out" ? (
            <span className="pb-1 text-[11px] font-medium text-muted">
              Unavailable
            </span>
          ) : (
            <AddToCartButton item={toCartItem(item)} />
          )}
        </div>
      </div>
    </article>
  );
}
