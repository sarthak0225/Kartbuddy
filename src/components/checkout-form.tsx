"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  ShoppingBasket,
} from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { placeOrder, type PlaceOrderState } from "@/app/(shop)/checkout/actions";
import { formatINR, pluralize } from "@/lib/utils";

type StoreInfo = {
  name: string;
  addressLine: string;
  locality: string;
  city: string;
  pincode: string;
  phone: string;
};

const initialState: PlaceOrderState = { error: null };

export function CheckoutForm({
  store,
  slots,
}: {
  store: StoreInfo;
  slots: string[];
}) {
  const { items, ready, count, subtotalPaise } = useCart();
  const [state, formAction] = useActionState(placeOrder, initialState);

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="h-8 w-56 animate-pulse rounded-full bg-line/60" />
        <div className="mt-8 h-80 animate-pulse rounded-3xl bg-line/40" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime/60 text-forest">
          <ShoppingBasket className="h-8 w-8" strokeWidth={1.8} />
        </span>
        <h1 className="mt-5 text-3xl font-semibold">Your basket is empty</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          Add a few items from the verified shelf before choosing a pickup
          window.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
        >
          Shop the shelves
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to basket
      </Link>

      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-leaf">
          Pickup checkout
        </p>
        <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">
          When will you collect?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
          Choose a two-hour window. Staff will pick and pack your basket from
          the shelf — you pay at the counter when you arrive.
        </p>
      </div>

      <div className="mt-9 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <form
          action={formAction}
          className="overflow-hidden rounded-3xl border border-line bg-cream shadow-soft"
        >
          <input
            type="hidden"
            name="items"
            value={JSON.stringify(
              items.map((item) => ({
                storeProductId: item.storeProductId,
                quantity: item.quantity,
              })),
            )}
          />

          <div className="border-b border-line/70 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-forest text-[11px] font-bold text-cream">
                1
              </span>
              <h2 className="text-lg font-semibold">Your details</h2>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-muted">
                  Name at the counter
                </span>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Ananya Sharma"
                  autoComplete="name"
                  className="mt-1.5 w-full rounded-2xl border border-line bg-paper/50 px-3.5 py-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-forest/40 focus:bg-cream"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-muted">
                  Phone number
                </span>
                <input
                  name="phone"
                  type="tel"
                  required
                  inputMode="tel"
                  placeholder="+91 98450 12345"
                  autoComplete="tel"
                  className="mt-1.5 w-full rounded-2xl border border-line bg-paper/50 px-3.5 py-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-forest/40 focus:bg-cream"
                />
              </label>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              We only use this to match your basket at the pickup counter.
            </p>
          </div>

          <div className="border-b border-line/70 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-forest text-[11px] font-bold text-cream">
                2
              </span>
              <h2 className="text-lg font-semibold">Pickup window</h2>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-paper/70 p-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/60 text-forest">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">
                  {store.name}, {store.locality}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  {store.addressLine}, {store.city} {store.pincode}
                </p>
              </div>
            </div>

            <label className="mt-4 block">
              <span className="text-xs font-semibold text-muted">
                Choose a two-hour window
              </span>
              <div className="relative mt-1.5">
                <CalendarClock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <select
                  name="slot"
                  required
                  defaultValue={slots[0] ?? ""}
                  className="w-full appearance-none rounded-2xl border border-line bg-paper/50 py-3 pl-10 pr-9 text-sm outline-none transition-colors focus:border-forest/40 focus:bg-cream"
                >
                  {slots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted">
                  ▾
                </span>
              </div>
            </label>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
              <Clock3 className="h-3 w-3" /> We&apos;ll hold your items for 30
              minutes past the window.
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-forest text-[11px] font-bold text-cream">
                3
              </span>
              <h2 className="text-lg font-semibold">Anything we should know?</h2>
            </div>
            <label className="mt-4 block">
              <span className="sr-only">Order note</span>
              <textarea
                name="note"
                rows={3}
                maxLength={300}
                placeholder="Optional — e.g. keep the spinach separate, call on arrival…"
                className="w-full resize-none rounded-2xl border border-line bg-paper/50 px-3.5 py-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-forest/40 focus:bg-cream"
              />
            </label>

            {state.error ? (
              <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700">
                {state.error}
              </p>
            ) : null}

            <div className="mt-5">
              <SubmitButton total={formatINR(subtotalPaise)} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-leaf" /> No online payment
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-leaf" /> Check before you
                pay
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3 text-leaf" /> Free pickup
              </span>
            </div>
          </div>
        </form>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Your basket</h2>
              <span className="text-[11px] text-muted">
                {pluralize(count, "item")}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {items.map((item) => (
                <li
                  key={item.storeProductId}
                  className="flex items-center gap-3"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-base">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className="text-[10px] text-muted">
                      {item.quantity} × {formatINR(item.pricePaise)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">
                    {formatINR(item.pricePaise * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatINR(subtotalPaise)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Pickup</dt>
                <dd className="text-emerald-700">Free</dd>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2 text-base">
                <dt className="font-semibold">Pay at counter</dt>
                <dd className="font-display text-xl font-semibold">
                  {formatINR(subtotalPaise)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-3 rounded-2xl border border-line/70 bg-paper/60 px-4 py-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Why pickup?</span> You see
            and check the actual item before paying. If something isn&apos;t
            right, the store fixes it at the counter.
          </div>
        </aside>
      </div>
    </section>
  );
}

function SubmitButton({ total }: { total: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:-translate-y-0.5 hover:bg-leaf disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? "Placing your order…" : `Place pickup order · ${total}`}
    </button>
  );
}
