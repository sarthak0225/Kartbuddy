"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, Check, ShoppingBasket, Undo2, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatINR } from "@/lib/utils";

const ADDED_TIMEOUT = 4200;
const REMOVED_TIMEOUT = 6000;

export function CartFeedback() {
  const {
    feedback,
    dismissFeedback,
    restore,
    subtotalPaise,
    count,
    setDrawerOpen,
  } = useCart();

  useEffect(() => {
    if (!feedback) return;
    const timeout =
      feedback.kind === "removed" ? REMOVED_TIMEOUT : ADDED_TIMEOUT;
    const timer = window.setTimeout(dismissFeedback, timeout);
    return () => window.clearTimeout(timer);
  }, [feedback, dismissFeedback]);

  if (!feedback) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-[70] flex justify-center sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-line bg-ink p-3 text-cream shadow-lift">
        {feedback.kind === "added" ? (
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime/15 text-lg">
              {feedback.item.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                <Check className="h-3.5 w-3.5 text-lime" />
                Added {feedback.addedQuantity > 1 ? `${feedback.addedQuantity} × ` : ""}
                {feedback.item.name}
              </p>
              <p className="mt-0.5 text-[10px] text-cream/55">
                {feedback.item.quantity} in basket · {formatINR(subtotalPaise)}{" "}
                subtotal
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                dismissFeedback();
                setDrawerOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-3 py-2 text-[11px] font-bold text-forest transition-transform hover:-translate-y-0.5"
            >
              <ShoppingBasket className="h-3.5 w-3.5" />
              View basket
            </button>
            <button
              type="button"
              onClick={dismissFeedback}
              aria-label="Dismiss notification"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-cream/40 hover:bg-cream/10 hover:text-cream"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : feedback.kind === "removed" ? (
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream/10 text-base opacity-70">
              {feedback.item.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold">
                Removed {feedback.item.name}
              </p>
              <p className="mt-0.5 text-[10px] text-cream/55">
                {count} item{count === 1 ? "" : "s"} left in basket
              </p>
            </div>
            <button
              type="button"
              onClick={() => restore(feedback.item)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cream/20 px-3 py-2 text-[11px] font-bold text-cream hover:border-lime/40 hover:text-lime"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <Link
              href="/cart"
              className="hidden shrink-0 text-[11px] font-semibold text-cream/60 hover:text-cream sm:inline"
            >
              Basket
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
              <AlertCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold">
                That&apos;s the limit for this item
              </p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-cream/55">
                {feedback.name} is capped at 20 per pickup order. Adjust it in
                your basket or call the store for a bulk request.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissFeedback}
              aria-label="Dismiss notification"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-cream/40 hover:bg-cream/10 hover:text-cream"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
