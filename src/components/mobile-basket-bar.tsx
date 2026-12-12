"use client";

import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBasket } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatINR, pluralize } from "@/lib/utils";

export function MobileBasketBar() {
  const pathname = usePathname();
  const { ready, count, subtotalPaise, setDrawerOpen } = useCart();

  const hiddenRoute =
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/order");

  if (!ready || count === 0 || hiddenRoute) return null;

  return (
    <div className="fixed inset-x-3 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 md:hidden">
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl bg-forest px-4 py-3 text-cream shadow-lift transition-transform active:scale-[0.99]"
        aria-label={`Open basket, ${pluralize(count, "item")}, ${formatINR(subtotalPaise)}`}
      >
        <span className="relative grid h-9 w-9 place-items-center rounded-full bg-lime text-forest">
          <ShoppingBasket className="h-4 w-4" />
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] font-bold text-lime">
            {count}
          </span>
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-[10px] font-medium text-cream/55">
            {pluralize(count, "item")} · pickup
          </span>
          <span className="block text-sm font-semibold">
            {formatINR(subtotalPaise)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-2 text-xs font-bold text-forest">
          View basket <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>
    </div>
  );
}
