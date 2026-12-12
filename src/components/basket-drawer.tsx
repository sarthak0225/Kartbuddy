"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from "lucide-react";
import { MAX_PER_ITEM, useCart } from "@/components/cart-provider";
import { formatINR, pluralize } from "@/lib/utils";

export function BasketDrawer() {
  const {
    items,
    count,
    subtotalPaise,
    drawerOpen,
    setDrawerOpen,
    setQuantity,
    remove,
    ready,
  } = useCart();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Close on every route change so the sheet never covers the next page.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, setDrawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-end sm:items-stretch">
      <button
        type="button"
        aria-label="Close basket"
        onClick={() => setDrawerOpen(false)}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your pickup basket"
        className="relative flex max-h-[88vh] w-full flex-col rounded-t-3xl bg-paper shadow-lift sm:max-h-none sm:w-[420px] sm:rounded-none"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-leaf">
              Pickup basket
            </p>
            <h2 className="mt-0.5 font-display text-xl font-semibold">
              {ready && count > 0
                ? `${pluralize(count, "item")} ready`
                : "Nothing in the basket"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close basket"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-cream text-muted transition-colors hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-lime/60 text-forest">
              <ShoppingBasket className="h-7 w-7" strokeWidth={1.8} />
            </span>
            <p className="mt-4 text-lg font-semibold">Your basket is empty.</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
              Add verified stock from the shelf and review it here before
              choosing a pickup slot.
            </p>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              Continue shopping <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line/70 overflow-y-auto px-4">
              {items.map((item) => (
                <li key={item.storeProductId} className="flex gap-3 py-3.5">
                  <Link
                    href={`/shop/${item.slug}`}
                    onClick={() => setDrawerOpen(false)}
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-cream text-2xl"
                  >
                    {item.emoji}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-muted">
                          {item.unitLabel} · Aisle {item.aisle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.storeProductId)}
                        aria-label={`Remove ${item.name}`}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center rounded-full border border-line bg-cream">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity <= 1
                              ? remove(item.storeProductId)
                              : setQuantity(
                                  item.storeProductId,
                                  item.quantity - 1,
                                )
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted hover:text-ink"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-[12px] font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(
                              item.storeProductId,
                              item.quantity + 1,
                            )
                          }
                          disabled={item.quantity >= MAX_PER_ITEM}
                          aria-label={`Increase ${item.name} quantity`}
                          className="grid h-9 w-9 place-items-center rounded-full text-muted hover:text-ink disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-[13px] font-semibold">
                        {formatINR(item.pricePaise * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line bg-cream px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">
                  Subtotal · {pluralize(count, "item")}
                </span>
                <span className="font-display text-xl font-semibold">
                  {formatINR(subtotalPaise)}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Pay at the pickup counter. No online payment in the pilot.
              </p>
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
              >
                Choose pickup time <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="mt-2 inline-flex w-full items-center justify-center rounded-full border border-line px-5 py-2.5 text-xs font-semibold text-forest hover:bg-paper"
              >
                View full basket
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
