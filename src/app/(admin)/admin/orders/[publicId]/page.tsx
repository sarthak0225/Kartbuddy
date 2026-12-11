import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Phone,
  QrCode as QrCodeIcon,
  ScanLine,
  ShieldCheck,
  StickyNote,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/submit-buttons";
import { OrderStatusChip } from "@/components/order-status-chip";
import { QrCode } from "@/components/qr-code";
import {
  advanceOrderFromAdminAction,
  cancelOrderAction,
} from "@/app/(admin)/admin/actions";
import { getAdminOrder } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import {
  nextOrderActionLabel,
  nextOrderStatus,
  orderStatusLabel,
  pickupStatusSteps,
} from "@/lib/order-status";
import { pickupPayload } from "@/lib/qr";
import { formatINR, formatTime, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const { publicId } = await params;
  const data = await getAdminOrder(session.storeId, publicId);
  if (!data) notFound();

  const { order, items, events } = data;
  const next = nextOrderStatus[order.status];
  const actionLabel = nextOrderActionLabel[order.status];
  const closed = order.status === "completed" || order.status === "cancelled";
  const canAdvance = Boolean(next && actionLabel && next !== "completed");
  const stepIndex = pickupStatusSteps.indexOf(order.status);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div>
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      <div className="mt-3">
        <PageHeader
          eyebrow={`Order · ${order.publicId}`}
          title={order.customerName}
          description={`Placed ${timeAgo(order.createdAt)} · ${order.mode === "pickup" ? "Pickup" : "Delivery"} · ${formatINR(order.totalPaise)}`}
          actions={
            <>
              <Link
                href={`/order/${order.publicId}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
              >
                Shopper view <ArrowUpRight className="h-4 w-4" />
              </Link>
              {order.status === "ready" ? (
                <Link
                  href="/staff/scan"
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
                >
                  <ScanLine className="h-4 w-4" /> Scan to hand over
                </Link>
              ) : canAdvance ? (
                <form action={advanceOrderFromAdminAction}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <SubmitButton
                    pendingLabel="Advancing…"
                    className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                  >
                    {actionLabel}
                  </SubmitButton>
                </form>
              ) : null}
            </>
          }
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <OrderStatusChip status={order.status} />
        <StatusPill tone={order.paymentStatus === "paid" ? "emerald" : "amber"}>
          {order.paymentStatus === "paid" ? "Paid" : "Payment due"}
        </StatusPill>
        {order.status === "cancelled" ? (
          <StatusPill tone="rose">Cancelled</StatusPill>
        ) : null}
        {order.pickedUpAt ? (
          <StatusPill tone="stone">
            Collected {timeAgo(order.pickedUpAt)}
          </StatusPill>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <div className="space-y-4">
          <SectionCard
            title="Basket"
            description={`${items.length} lines · ${totalUnits} units`}
          >
            <ul className="divide-y divide-line/60">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-xl">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {item.unitLabel} · {formatINR(item.unitPricePaise)} each
                    </p>
                  </div>
                  <span className="text-[11px] text-muted">×{item.quantity}</span>
                  <span className="w-20 text-right text-xs font-semibold">
                    {formatINR(item.lineTotalPaise)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line/70 bg-paper/40 px-5 py-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatINR(order.subtotalPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Pickup fee</dt>
                <dd>{order.feePaise === 0 ? "Free" : formatINR(order.feePaise)}</dd>
              </div>
              <div className="flex justify-between border-t border-line/60 pt-2 text-sm font-semibold">
                <dt>Total</dt>
                <dd>{formatINR(order.totalPaise)}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            title="Order timeline"
            description="Every status change is recorded with an actor."
          >
            <ol className="relative space-y-0 px-5 py-4">
              {events.map((event, index) => (
                <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < events.length - 1 ? (
                    <span className="absolute left-[11px] top-6 h-full w-px bg-line" />
                  ) : null}
                  <span
                    className={`relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                      event.status === "cancelled"
                        ? "bg-rose-100 text-rose-600"
                        : event.status === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-lime/50 text-forest"
                    }`}
                  >
                    {event.status === "cancelled" ? (
                      <XCircle className="h-3 w-3" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold">
                        {orderStatusLabel[event.status]}
                      </p>
                      <time className="text-[10px] text-muted">
                        {formatTime(event.createdAt)} · {timeAgo(event.createdAt)}
                      </time>
                    </div>
                    {event.note ? (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                        {event.note}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-[10px] text-muted/80">
                      by {event.actor}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Pickup verified steps">
            <ol className="space-y-2 px-5 py-4 text-[11px]">
              {pickupStatusSteps.map((status, index) => (
                <li key={status} className="flex items-center gap-2">
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[9px] font-bold ${
                      stepIndex >= index || order.status === "completed"
                        ? "bg-forest text-cream"
                        : "bg-paper text-muted"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={
                      stepIndex >= index
                        ? "font-semibold text-ink"
                        : "text-muted"
                    }
                  >
                    {orderStatusLabel[status]}
                  </span>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard title="Customer">
            <div className="space-y-3 px-5 py-4 text-xs">
              <p className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-leaf" /> {order.customerName}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-leaf" /> {order.customerPhone}
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-leaf" />{" "}
                {order.pickupSlot ?? "No slot chosen"}
              </p>
              {order.note ? (
                <p className="flex items-start gap-2 rounded-xl bg-paper/60 px-3 py-2 text-[11px] leading-relaxed text-muted">
                  <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                  {order.note}
                </p>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard title="Counter evidence">
            <div className="space-y-2 px-5 py-4 text-[11px]">
              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <CreditCard className="h-3.5 w-3.5" /> Payment
                </span>
                <span className="text-right font-semibold">
                  {order.paymentStatus === "paid"
                    ? `Paid · ${order.paymentConfirmedBy ?? "staff"}`
                    : "Awaiting counter payment"}
                </span>
              </div>
              {order.paymentConfirmedAt ? (
                <p className="text-right text-[10px] text-muted">
                  {formatTime(order.paymentConfirmedAt)}
                </p>
              ) : null}
              <div className="flex items-start justify-between gap-2 border-t border-line/60 pt-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <ShieldCheck className="h-3.5 w-3.5" /> Handover
                </span>
                <span className="text-right font-semibold">
                  {order.pickedUpAt
                    ? `Collected · ${order.pickedUpBy ?? "staff"}`
                    : "Not collected"}
                </span>
              </div>
              {order.pickedUpAt ? (
                <p className="text-right text-[10px] text-muted">
                  {formatTime(order.pickedUpAt)}
                </p>
              ) : null}
              {order.cancelReason ? (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-[10px] leading-relaxed text-rose-700">
                  {order.cancelReason}
                </p>
              ) : null}
            </div>
          </SectionCard>

          {order.status === "ready" || order.paymentStatus === "paid" ? (
            <SectionCard title="Pickup QR">
              <div className="px-5 py-4 text-center">
                <div className="mx-auto w-36 rounded-2xl bg-paper p-2">
                  <QrCode
                    value={pickupPayload(order.publicId)}
                    size={140}
                    label={`Pickup QR for ${order.publicId}`}
                    className="[&_svg]:h-auto [&_svg]:w-full"
                  />
                </div>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-muted">
                  <QrCodeIcon className="h-3 w-3" /> Scan at the counter to verify
                </p>
              </div>
            </SectionCard>
          ) : null}

          {!closed ? (
            <SectionCard title="Cancel order" description="This cannot be undone.">
              <form action={cancelOrderAction} className="space-y-2 px-5 py-4">
                <input type="hidden" name="orderId" value={order.id} />
                <input
                  name="reason"
                  maxLength={240}
                  placeholder="Reason (optional)"
                  className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
                />
                <ConfirmSubmit
                  message={`Cancel ${order.publicId}? The shopper's tracking page will show cancelled.`}
                  pendingLabel="Cancelling…"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancel order
                </ConfirmSubmit>
              </form>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}
