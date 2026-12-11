import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PackageCheck,
  QrCode as QrCodeIcon,
  ScanLine,
  ShoppingBasket,
  XCircle,
} from "lucide-react";
import { OrderStatusChip } from "@/components/order-status-chip";
import { QrCode } from "@/components/qr-code";
import { getOrdersWithItems, getStore } from "@/db/queries";
import {
  nextOrderActionLabel,
  nextOrderStatus,
  pickupStatusSteps,
} from "@/lib/order-status";
import { pickupPayload } from "@/lib/qr";
import {
  formatINR,
  formatTime,
  pluralize,
  timeAgo,
} from "@/lib/utils";
import { advanceOrderAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order queue" };

const liveStatuses = ["placed", "accepted", "picking", "packed", "ready"];

export default async function StaffOrdersPage() {
  const store = await getStore();
  if (!store) {
    return (
      <div className="rounded-3xl border border-line bg-cream p-10 text-center">
        <h1 className="text-2xl font-semibold">No pilot store found</h1>
        <p className="mt-2 text-sm text-muted">Run npm run db:setup first.</p>
      </div>
    );
  }

  const orders = await getOrdersWithItems(store.id);
  const liveOrders = orders.filter((order) =>
    liveStatuses.includes(order.status),
  );
  const readyOrders = liveOrders.filter((order) => order.status === "ready");
  const closedOrders = orders.filter(
    (order) => order.status === "completed" || order.status === "cancelled",
  );
  const units = liveOrders.reduce((sum, order) => sum + order.unitCount, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
            Order queue · {store.name}
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            Pick, pack, hand over.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Every status change updates the shopper&apos;s tracking page. Move
            orders forward only when the work is actually done.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl border border-line bg-cream px-4 py-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              Live orders
            </p>
            <p className="mt-1 font-display text-xl font-semibold">
              {liveOrders.length}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-cream px-4 py-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              At counter
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-emerald-700">
              {readyOrders.length}
            </p>
          </div>
          <div className="hidden rounded-2xl border border-line bg-cream px-4 py-3 sm:block">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              Items to pick
            </p>
            <p className="mt-1 font-display text-xl font-semibold">
              {units}
            </p>
          </div>
        </div>
      </div>

      {liveOrders.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-line bg-cream/60 px-6 py-16 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime/50 text-forest">
            <PackageCheck className="h-7 w-7" strokeWidth={1.8} />
          </span>
          <h2 className="mt-4 text-2xl font-semibold">The queue is clear.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            New pickup orders appear here the moment a shopper checks out. Keep
            the shelf walks current while you wait.
          </p>
          <Link
            href="/staff/walk"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
          >
            <ClipboardList className="h-4 w-4" /> Start a shelf walk
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {liveOrders.map((order) => {
            const stepIndex = pickupStatusSteps.indexOf(order.status);
            const next = nextOrderStatus[order.status];
            const actionLabel = nextOrderActionLabel[order.status];
            return (
              <article
                key={order.id}
                className={`overflow-hidden rounded-3xl border bg-cream ${
                  order.status === "ready"
                    ? "border-emerald-300 ring-1 ring-emerald-100"
                    : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-bold ${
                        order.status === "ready"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-lime/50 text-forest"
                      }`}
                    >
                      {order.customerName.charAt(0)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">
                          {order.customerName}
                        </h2>
                        <span className="font-mono text-[10px] text-muted">
                          {order.publicId}
                        </span>
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3 w-3" /> {order.pickupSlot}
                        </span>
                        <span>·</span>
                        <span>{timeAgo(order.createdAt)}</span>
                        <span>·</span>
                        <a
                          href={`tel:${order.customerPhone.replace(/\s/g, "")}`}
                          className="font-medium text-forest hover:underline"
                        >
                          {order.customerPhone}
                        </a>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <OrderStatusChip status={order.status} />
                    {order.status === "ready" ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                          order.paymentStatus === "paid"
                            ? "bg-emerald-600 text-cream"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.paymentStatus === "paid" ? "Paid" : "Payment due"}
                      </span>
                    ) : null}
                    <span className="font-display text-lg font-semibold">
                      {formatINR(order.totalPaise)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-1 items-center gap-1">
                        {pickupStatusSteps.slice(0, 5).map((step, index) => (
                          <span
                            key={step}
                            className={`h-1.5 flex-1 rounded-full ${
                              index <= stepIndex ? "bg-leaf" : "bg-line"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-muted">
                        {stepIndex + 1} / 5
                      </span>
                    </div>
                    <p className="mt-1.5 text-[10px] text-muted">
                      {order.itemCount} lines · {order.unitCount} items ·{" "}
                      {pluralize(order.items.length, "line")} shown below
                    </p>

                    <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center gap-2 text-[11px]"
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-paper text-xs">
                            {item.emoji}
                          </span>
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                          <span className="shrink-0 font-semibold">
                            ×{item.quantity}
                          </span>
                          <span className="w-12 shrink-0 text-right text-muted">
                            {formatINR(item.lineTotalPaise)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.note ? (
                      <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                        <span className="font-semibold">Customer note:</span>{" "}
                        {order.note}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 lg:flex-col lg:items-stretch">
                    {order.status === "ready" ? (
                      <Link
                        href="/staff/scan"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-emerald-700"
                      >
                        <ScanLine className="h-3.5 w-3.5" /> Scan to hand over
                      </Link>
                    ) : next && actionLabel ? (
                      <form action={advanceOrderAction}>
                        <input type="hidden" name="orderId" value={order.id} />
                        <button
                          type="submit"
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-leaf"
                        >
                          {actionLabel}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : null}
                    <Link
                      href={`/order/${order.publicId}`}
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-line px-3 py-2 text-[10px] font-semibold text-muted transition-colors hover:border-forest/30 hover:text-forest"
                    >
                      Shopper view <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    {order.status === "ready" ? (
                      <details className="relative">
                        <summary className="inline-flex cursor-pointer list-none items-center justify-center gap-1 rounded-full border border-line px-3 py-2 text-[10px] font-semibold text-muted hover:border-forest/30 hover:text-forest">
                          <QrCodeIcon /> Pickup QR
                        </summary>
                        <div className="mt-2 flex justify-center rounded-2xl border border-line bg-cream p-2 lg:absolute lg:right-0 lg:z-20 lg:w-40">
                          <QrCode
                            value={pickupPayload(order.publicId)}
                            size={140}
                            label={`Pickup QR for ${order.publicId}`}
                            className="w-32 [&_svg]:h-auto [&_svg]:w-full"
                          />
                        </div>
                      </details>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {closedOrders.length > 0 ? (
        <details className="group mt-8 rounded-3xl border border-line bg-cream/60 p-4 sm:p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-semibold">
                Completed & cancelled
              </span>
              <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">
                {closedOrders.length}
              </span>
            </div>
            <span className="text-[10px] text-muted group-open:hidden">
              Show history
            </span>
            <span className="hidden text-[10px] text-muted group-open:inline">
              Hide
            </span>
          </summary>

          <ul className="mt-4 divide-y divide-line/60">
            {closedOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center gap-3 py-3 text-xs"
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                    order.status === "completed"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {order.status === "completed" ? (
                    <ShoppingBasket className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {order.customerName}{" "}
                    <span className="font-mono text-[10px] font-normal text-muted">
                      {order.publicId}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {order.pickupSlot} · {order.unitCount} items ·{" "}
                    {formatINR(order.totalPaise)} · {formatTime(order.createdAt)}
                  </p>
                </div>
                <OrderStatusChip status={order.status} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
