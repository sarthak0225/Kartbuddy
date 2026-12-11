"use client";

import { Check, Minus, Plus, ShoppingBasket } from "lucide-react";
import { useState } from "react";
import {
  MAX_PER_ITEM,
  useCart,
  type CartItem,
} from "@/components/cart-provider";
import { cn, formatINR } from "@/lib/utils";

type Props = {
  item: Omit<CartItem, "quantity">;
  disabled?: boolean;
  disabledLabel?: string;
};

export function PurchasePanel({
  item,
  disabled = false,
  disabledLabel = "Out of stock",
}: Props) {
  const { add, items } = useCart();
  const [quantity, setQuantity] = useState(1);
  const existing = items.find(
    (line) => line.storeProductId === item.storeProductId,
  );
  const inBasket = existing?.quantity ?? 0;
  const atLimit = inBasket >= MAX_PER_ITEM;
  const canAdd = !disabled && !atLimit;

  return (
    <div className="rounded-3xl border border-line bg-cream p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          Quantity
        </span>
        <span className="text-xs text-muted">
          {formatINR(item.pricePaise * quantity)} total
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex items-center rounded-full border border-line bg-paper/60">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:text-ink disabled:opacity-40"
            disabled={quantity <= 1 || disabled}
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-7 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(20, value + 1))}
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:text-ink disabled:opacity-40"
            disabled={quantity >= 20 || disabled}
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => add(item, quantity)}
          disabled={!canAdd}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-all",
            !canAdd
              ? "cursor-not-allowed bg-stone-200 text-stone-500"
              : inBasket > 0
                ? "bg-leaf text-cream hover:-translate-y-0.5 hover:bg-forest"
                : "bg-forest text-cream hover:-translate-y-0.5 hover:bg-leaf",
          )}
        >
          {disabled ? (
            disabledLabel
          ) : atLimit ? (
            "Basket limit reached"
          ) : inBasket > 0 ? (
            <>
              <Plus className="h-4 w-4" /> Add {quantity} more
            </>
          ) : (
            <>
              <ShoppingBasket className="h-4 w-4" /> Add to basket
            </>
          )}
        </button>
      </div>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
        {inBasket > 0 ? (
          <>
            <Check className="h-3.5 w-3.5 text-leaf" />
            <span className="font-semibold text-forest">{inBasket}</span> of this
            item already in your basket
          </>
        ) : (
          "Free pickup · Pay at the counter · No online payment in pilot"
        )}
      </p>
    </div>
  );
}
