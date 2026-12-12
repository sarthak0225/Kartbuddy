"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBasket, Sparkles, Store } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/shop", label: "Shop", icon: Store, exact: false },
  { href: "/#how-it-works", label: "How it works", icon: Sparkles, exact: false },
];

export function ShopBottomNav() {
  const pathname = usePathname();
  const { ready, count, setDrawerOpen } = useCart();

  return (
    <nav
      aria-label="Shopper navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 pb-safe backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "min-touch flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition-colors",
                active ? "text-forest" : "text-muted hover:text-ink",
              )}
            >
              <link.icon
                className={cn("h-5 w-5", active && "text-forest")}
                strokeWidth={active ? 2.2 : 1.9}
              />
              <span className="truncate">{link.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-haspopup="dialog"
          aria-label={`Open pickup basket, ${count} items`}
          className="min-touch relative flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold text-muted transition-colors hover:text-ink"
        >
          <span className="relative">
            <ShoppingBasket className="h-5 w-5" strokeWidth={1.9} />
            {ready && count > 0 ? (
              <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[9px] font-bold leading-4 text-lime">
                {count}
              </span>
            ) : null}
          </span>
          <span>Basket</span>
        </button>
      </div>
    </nav>
  );
}
