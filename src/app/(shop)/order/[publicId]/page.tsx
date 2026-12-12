import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  Phone,
  ShoppingBasket,
} from "lucide-react";
import { AutoRefresh } from "@/components/auto-refresh";
import { Barcode } from "@/components/barcode";
import { getOrder, getStore } from "@/db/queries";
import type { OrderStatus } from "@/db/schema";
import { formatDate, formatINR, formatTime, pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

const steps: {
  status: OrderStatus;
  label: string;
  description: string;
}[] = [
  {
    status: "placed",
    label: "Order placed",
    description: "We received your pickup request.",
  },
  {
    status: "accepted",
    label: "Accepted",
    description: "The store confirmed your basket.",
  },
  {
    status: "picking",
    label: "Picking",
    description: "A staff member is collecting your items.",
  },
  {
    status: "packed",
    label: "Packed",
    description: "Your basket is packed and checked.",
  },
  {
    status: "ready",
    label: "Ready for pickup",
    description: "Waiting for you at the pickup counter.",
  },
  {
    status: "completed",
    label: "Picked up",
    description: "Collected and paid at the counter.",
  },
];

const statusStyles: Record<OrderStatus, string> = {
  placed: "bg-sky-50 text-sky-700 ring-sky-200",
  accepted: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  picking: "bg-amber-50 text-amber-800 ring-amber-200",
  packed: "bg-teal-50 text-teal-700 ring-teal-200",
  ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  completed: "bg-stone-100 text-stone-600 ring-stone-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

const statusLabel: Record<OrderStatus, string> = {
  placed: "Placed",
  accepted: "Accepted",
  picking: "Picking",
  packed: "Packed",
  ready: "Ready",
  completed: "Picked up",
  cancelled: "Cancelled",
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const [data, store] = await Promise.all([getOrder(publicId), getStore()]);
  if (!data) notFound();

  const { order, items, events } = data;
  const currentIndex = steps.findIndex((step) => step.status === order.status);
  const isCancelled = order.status === "cancelled";
  const isReady = order.status === "ready";
  const isCompleted = order.status === "completed";

  const eventByStatus = new Map<OrderStatus, (typeof events)[number]>();
  for (const event of events) {
    eventByStatus.set(event.status, event);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {!isCancelled && !isCompleted ? <AutoRefresh /> : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-leaf">
            Pickup order · {order.publicId}
          </p>
          <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">
            {isCancelled
              ? "This order was cancelled."
              : isCompleted
                ? "Picked up. Hope it was fresh."
                : isReady
                  ? "Ready at the counter."
                  : "You're in the pickup queue."}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            {isCancelled
              ? "Nothing was charged. If this was a mistake, call the store and we'll help you rebuild the basket."
              : `Placed ${formatDate(order.createdAt)} at ${formatTime(order.createdAt)} for ${order.customerName}. We'll show the live status here as the store packs it.`}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ring-inset ${statusStyles[order.status]}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {statusLabel[order.status]}
        </span>
      </div>

      {isReady ? (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-600 text-cream">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Your basket is ready
              </p>
              <p className="text-xs text-emerald-800/70">
                Pickup window · {order.pickupSlot ?? "Today"}
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-cream/80 px-4 py-2 text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted">
              Pickup code
            </p>
            <p className="font-mono text-lg font-bold tracking-[0.14em] text-forest">
              {order.publicId}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
        <div className="space-y-4">
          <div className="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Order status</h2>
              <span className="text-[11px] text-muted">
                Updates as the store works
              </span>
            </div>

            {isCancelled ? (
              <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                The store cancelled this order. Call{" "}
                <a
                  className="font-semibold underline"
                  href={`tel:${store?.phone.replace(/\s/g, "") ?? ""}`}
                >
                  {store?.phone ?? "the store"}
                </a>{" "}
                for details.
              </p>
            ) : (
              <ol className="mt-5 space-y-1">
                {steps.map((step, index) => {
                  const reached = index <= currentIndex;
                  const current = index === currentIndex;
                  const event = eventByStatus.get(step.status);
                  return (
                    <li key={step.status} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                            reached
                              ? "border-forest bg-forest text-cream"
                              : "border-line bg-cream text-muted"
                          } ${current ? "ring-4 ring-forest/10" : ""}`}
                        >
                          {reached ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            index + 1
                          )}
                        </span>
                        {index < steps.length - 1 ? (
                          <span
                            className={`w-px flex-1 ${
                              index < currentIndex
                                ? "bg-forest/30"
                                : "bg-line"
                            }`}
                            style={{ minHeight: "1.75rem" }}
                          />
                        ) : null}
                      </div>
                      <div className="pb-4">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <p
                            className={`text-sm font-semibold ${
                              reached ? "text-ink" : "text-muted"
                            }`}
                          >
                            {step.label}
                          </p>
                          {event ? (
                            <span className="text-[10px] text-muted">
                              {formatTime(event.createdAt)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-line bg-cream">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <h2 className="text-sm font-semibold">Your basket</h2>
              <span className="text-[11px] text-muted">
                {pluralize(items.length, "line")} ·{" "}
                {pluralize(
                  items.reduce((sum, item) => sum + item.quantity, 0),
                  "item",
                )}
              </span>
            </div>
            <ul className="divide-y divide-line/70">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-muted">
                      {item.quantity} × {formatINR(item.unitPricePaise)} ·{" "}
                      {item.unitLabel}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatINR(item.lineTotalPaise)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line bg-paper/40 px-5 py-4">
              <span className="text-sm font-semibold">Pay at counter</span>
              <span className="font-display text-2xl font-semibold">
                {formatINR(order.totalPaise)}
              </span>
            </div>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-3xl border border-line bg-forest p-5 text-cream shadow-soft">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-cream/50">
              Show this at the counter
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-[0.16em] text-lime">
              {order.publicId}
            </p>
            <div className="mt-4 w-full max-w-[210px]">
              <Barcode
                value={order.publicId}
                width={1.6}
                height={52}
                displayValue={false}
                lineColor="#d9f99d"
                className="h-auto w-full"
              />
              <p className="mt-1.5 text-center font-mono text-[10px] tracking-[0.22em] text-lime/60">
                {order.publicId}
              </p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-cream/60">
              Show this barcode at the counter. Staff scan it to verify the
              order, record payment, and complete the handover.
            </p>
          </div>

          <div className="rounded-3xl border border-line bg-cream p-5">
            <h2 className="text-sm font-semibold">Pickup details</h2>
            <div className="mt-3 flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/60 text-forest">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">{store?.name ?? "Store"}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  {store?.addressLine}, {store?.locality}
                  <br />
                  {store?.city} {store?.pincode}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-forest">
                <Clock3 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">Pickup window</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {order.pickupSlot ?? "Choose at checkout"}
                </p>
              </div>
            </div>
            {order.note ? (
              <div className="mt-4 rounded-2xl bg-paper/70 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Your note:</span>{" "}
                {order.note}
              </div>
            ) : null}
            <a
              href={`tel:${store?.phone.replace(/\s/g, "") ?? ""}`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
            >
              <Phone className="h-3.5 w-3.5" /> Call the store
            </a>
          </div>

          <Link
            href="/shop"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-line bg-cream px-5 py-3 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-cream"
          >
            <ShoppingBasket className="h-4 w-4" /> Continue shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </section>
  );
}
