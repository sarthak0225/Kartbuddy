"use client";

import { Check, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import {
  MAX_PER_ITEM,
  useCart,
  type CartItem,
} from "@/components/cart-provider";
import { cn } from "@/lib/utils";

type Props = {
  item: Omit<CartItem, "quantity">;
  quantity?: number;
  variant?: "icon" | "compact" | "full";
  className?: string;
};

export function AddToCartButton({
  item,
  quantity = 1,
  variant = "icon",
  className,
}: Props) {
  const { add, items, setQuantity, remove } = useCart();
  const line = items.find((row) => row.storeProductId === item.storeProductId);
  const inBasket = line?.quantity ?? 0;

  function handleAdd() {
    add(item, quantity);
  }

  function increase() {
    if (!line) {
      handleAdd();
      return;
    }
    setQuantity(item.storeProductId, line.quantity + 1);
  }

  function decrease() {
    if (!line) return;
    if (line.quantity <= 1) {
      remove(item.storeProductId);
      return;
    }
    setQuantity(item.storeProductId, line.quantity - 1);
  }

  if (variant === "full") {
    return (
      <div className={cn("w-full", className)}>
        {inBasket > 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-full border border-leaf/30 bg-lime/25 px-4 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
              <Check className="h-3.5 w-3.5" /> {inBasket} in basket
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={decrease}
                aria-label={
                  inBasket <= 1
                    ? `Remove ${item.name} from basket`
                    : `Decrease ${item.name} quantity`
                }
                className="grid h-8 w-8 place-items-center rounded-full bg-cream text-forest hover:bg-paper"
              >
                {inBasket <= 1 ? (
                  <Trash2 className="h-3.5 w-3.5" />
                ) : (
                  <Minus className="h-3.5 w-3.5" />
                )}
              </button>
              <span className="w-7 text-center text-sm font-bold text-forest">
                {inBasket}
              </span>
              <button
                type="button"
                onClick={increase}
                disabled={inBasket >= MAX_PER_ITEM}
                aria-label={`Increase ${item.name} quantity`}
                className="grid h-8 w-8 place-items-center rounded-full bg-cream text-forest hover:bg-paper disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:-translate-y-0.5 hover:bg-leaf"
          >
            <ShoppingBasket className="h-4 w-4" /> Add to basket
          </button>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    if (inBasket > 0) {
      return (
        <div
          className={cn(
            "inline-flex items-center rounded-full border border-forest/20 bg-cream text-forest",
            className,
          )}
        >
          <button
            type="button"
            onClick={decrease}
            aria-label={`Decrease ${item.name} quantity`}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-5 text-center text-xs font-bold">{inBasket}</span>
          <button
            type="button"
            onClick={increase}
            disabled={inBasket >= MAX_PER_ITEM}
            aria-label={`Increase ${item.name} quantity`}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-paper disabled:opacity-35"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={handleAdd}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-cream px-3 py-1.5 text-xs font-semibold text-forest transition-colors hover:bg-forest hover:text-cream",
          className,
        )}
        aria-label={`Add ${item.name} to basket`}
      >
        <Plus className="h-3.5 w-3.5" /> Add
      </button>
    );
  }

  if (inBasket > 0) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center rounded-full bg-forest text-cream",
          className,
        )}
      >
        <button
          type="button"
          onClick={decrease}
          aria-label={`Decrease ${item.name} quantity`}
          className="grid h-9 w-8 place-items-center rounded-full transition-colors hover:bg-cream/10"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span
          className="w-4 text-center text-xs font-bold"
          aria-label={`${inBasket} in basket`}
        >
          {inBasket}
        </span>
        <button
          type="button"
          onClick={increase}
          disabled={inBasket >= MAX_PER_ITEM}
          aria-label={`Increase ${item.name} quantity`}
          className="grid h-9 w-8 place-items-center rounded-full transition-colors hover:bg-cream/10 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-cream transition-all hover:scale-105 hover:bg-leaf sm:h-9 sm:w-9",
        className,
      )}
      aria-label={`Add ${item.name} to basket`}
    >
      <Plus className="h-4 w-4" />
    </button>
  );
}
