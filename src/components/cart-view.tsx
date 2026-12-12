"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  MapPin,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import { MAX_PER_ITEM, useCart } from "@/components/cart-provider";
import { formatINR, pluralize } from "@/lib/utils";

type StoreInfo = {
  name: string;
  addressLine: string;
  locality: string;
  city: string;
  pincode: string;
  phone: string;
  opensAt: string;
  closesAt: string;
};

export function CartView({ store }: { store: StoreInfo }) {
  const { items, ready, count, subtotalPaise, setQuantity, remove } = useCart();

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-full bg-line/60" />
        <div className="mt-8 h-64 animate-pulse rounded-3xl bg-line/40" />
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-leaf">
            Pickup basket
          </p>
          <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">
            {items.length > 0 ? "Almost on the shelf." : "Your basket is empty."}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
            {items.length > 0
              ? `${pluralize(count, "item")} reserved for a free pickup at ${store.name}. Pay at the counter when you collect.`
              : "Start with what's fresh today. Every item shows when a staff member last confirmed the shelf."}
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-cream"
        >
          Add more items <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-4xl border border-dashed border-line bg-cream/60 px-6 py-20 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime/60 text-forest">
            <ShoppingBasket className="h-8 w-8" strokeWidth={1.8} />
          </span>
          <h2 className="mt-5 text-2xl font-semibold">
            Nothing here yet — and that&apos;s okay.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Browse the verified shelf, add what looks good, and choose a pickup
            window. You only pay when you collect.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
          >
            Shop the shelves <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
          <div className="overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
            <ul className="divide-y divide-line/70">
              {items.map((item) => (
                <li key={item.storeProductId} className="flex gap-4 p-4 sm:p-5">
                  <Link
                    href={`/shop/${item.slug}`}
                    className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-paper text-4xl"
                  >
                    {item.emoji}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <Link
                        href={`/shop/${item.slug}`}
                        className="truncate text-[15px] font-semibold transition-colors hover:text-forest"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.unitLabel} · Aisle {item.aisle}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatINR(item.pricePaise)}
                        <span className="ml-1 text-[11px] font-normal text-muted">
                          each
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center rounded-full border border-line bg-paper/60">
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
                          className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:text-ink disabled:opacity-40"
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(item.storeProductId, item.quantity + 1)
                          }
                          disabled={item.quantity >= MAX_PER_ITEM}
                          className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:text-ink disabled:opacity-40"
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="w-20 text-right text-sm font-semibold">
                        {formatINR(item.pricePaise * item.quantity)}
                      </div>

                      <button
                        type="button"
                        onClick={() => remove(item.storeProductId)}
                        className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
              <div className="flex items-start gap-3 rounded-2xl bg-paper/70 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/60 text-forest">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Pickup at {store.name}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    {store.addressLine}, {store.locality}, {store.city}{" "}
                    {store.pincode}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">
                    Subtotal · {pluralize(count, "item")}
                  </dt>
                  <dd className="font-medium">{formatINR(subtotalPaise)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Pickup</dt>
                  <dd className="font-medium text-emerald-700">Free</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Online payment</dt>
                  <dd className="font-medium">At counter</dd>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-base">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-display text-xl font-semibold">
                    {formatINR(subtotalPaise)}
                  </dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:-translate-y-0.5 hover:bg-leaf"
              >
                Choose pickup time <ArrowRight className="h-4 w-4" />
              </Link>

              <div className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Pickup keeps your items off the delivery queue — and lets you
                check them before you pay.
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-line/70 bg-paper/60 px-4 py-3 text-[11px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">Pilot mode:</span> no
              online payment is collected. If an item isn&apos;t right at
              pickup, the store replaces it or removes it from the bill.
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
