"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBasket } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/staff", label: "Staff portal" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { count, ready, setDrawerOpen } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="Kartbuddy home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active =
              link.href === "/shop"
                ? pathname.startsWith("/shop")
                : link.href === "/staff"
                  ? pathname.startsWith("/staff")
                  : false;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-forest/8 text-forest"
                    : "text-muted hover:bg-forest/5 hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/shop"
            className="rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink md:hidden"
          >
            Shop
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Open pickup basket, ${count} items`}
            className="group relative inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <ShoppingBasket className="h-4 w-4" strokeWidth={2.2} />
            <span className="hidden sm:inline">Basket</span>
            <span
              className={cn(
                "grid min-w-5 place-items-center rounded-full bg-lime px-1.5 text-[11px] font-bold leading-5 text-forest transition-opacity",
                ready && count > 0 ? "opacity-100" : "opacity-0",
              )}
            >
              {ready ? count : 0}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
