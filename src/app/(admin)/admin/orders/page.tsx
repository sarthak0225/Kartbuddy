import Link from "next/link";
import {
  ArrowRight,
  Download,
  Filter,
  Search,
  ShoppingBag,
  Wallet,
  Clock3,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { Pagination } from "@/components/admin/pagination";
import { OrderStatusChip } from "@/components/order-status-chip";
import { getAdminOrders } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { orderStatusLabel } from "@/lib/order-status";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const statuses = [
  "placed",
  "accepted",
  "picking",
  "packed",
  "ready",
  "completed",
  "cancelled",
] as const;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const params = await searchParams;
  const data = await getAdminOrders(session.storeId, {
    q: params.q,
    status: params.status,
    page: Number(params.page ?? 1) || 1,
    perPage: 10,
  });

  const ready = data.orders.filter((order) => order.status === "ready");
  const unpaid = data.orders.filter(
    (order) => order.paymentStatus !== "paid" && order.status !== "cancelled",
  );
  const value = data.orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.totalPaise, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Orders"
        title="Every pickup, one queue."
        description="Search by order code, customer or phone. Open an order for its full timeline, items, payment state and handover evidence."
        actions={
          <>
            <Link
              href="/admin/data"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              <Download className="h-4 w-4" /> Export
            </Link>
            <Link
              href="/staff/scan"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              Scan pickup <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Matching orders"
          value={String(data.total)}
          hint="All time"
          icon={<ShoppingBag className="h-4 w-4" />}
        />
        <AdminStat
          label="Ready now"
          value={String(ready.length)}
          hint="On this page"
          icon={<Clock3 className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Payment pending"
          value={String(unpaid.length)}
          hint="On this page"
          icon={<Wallet className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="Page value"
          value={formatINR(value)}
          hint="Non-cancelled"
          icon={<Wallet className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Orders"
        description="Newest first. Cancelling and advancing status are audited against your account."
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={data.q}
              placeholder="Search code, name or phone"
              className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
            />
          </label>
          <label className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <select
              name="status"
              defaultValue={data.status}
              className="rounded-xl border border-line bg-cream py-2 pl-8 pr-7 text-xs outline-none focus:border-forest/40"
            >
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {orderStatusLabel[status]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
          >
            Apply
          </button>
          {data.q || data.status ? (
            <Link
              href="/admin/orders"
              className="text-[11px] font-semibold text-muted hover:text-forest"
            >
              Clear
            </Link>
          ) : null}
        </form>

        {data.orders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No orders match."
              body="Try a different search term or status. New pickup orders appear here as soon as they are placed."
              action={{ href: "/admin/orders", label: "Reset filters" }}
            />
          </div>
        ) : (
          <>
          <ul className="divide-y divide-line/60 md:hidden">
            {data.orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.publicId}`}
                  className="block px-4 py-3.5 active:bg-paper/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {order.customerName}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-muted">
                        {order.publicId} · {timeAgo(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusChip status={order.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted">
                    <span>{order.pickupSlot ?? "No slot"}</span>
                    <span>
                      {order.unitCount} units · {order.itemCount} lines
                    </span>
                    <span className="font-semibold text-ink">
                      {formatINR(order.totalPaise)}
                    </span>
                    <StatusPill
                      tone={
                        order.paymentStatus === "paid"
                          ? "emerald"
                          : order.status === "cancelled"
                            ? "stone"
                            : "amber"
                      }
                    >
                      {order.paymentStatus === "paid" ? "Paid" : "Due"}
                    </StatusPill>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Order</th>
                  <th className="px-3 py-2.5 font-semibold">Customer</th>
                  <th className="px-3 py-2.5 font-semibold">Pickup</th>
                  <th className="px-3 py-2.5 font-semibold">Items</th>
                  <th className="px-3 py-2.5 font-semibold">Total</th>
                  <th className="px-3 py-2.5 font-semibold">Payment</th>
                  <th className="px-3 py-2.5 font-semibold">Placed</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.orders.map((order) => (
                  <tr key={order.id} className="hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${order.publicId}`}
                        className="font-mono text-[11px] font-semibold hover:text-forest"
                      >
                        {order.publicId}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{order.customerName}</p>
                      <p className="text-[10px] text-muted">
                        {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {order.pickupSlot ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {order.unitCount} / {order.itemCount} lines
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {formatINR(order.totalPaise)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill
                        tone={
                          order.paymentStatus === "paid"
                            ? "emerald"
                            : order.status === "cancelled"
                              ? "stone"
                              : "amber"
                        }
                      >
                        {order.paymentStatus === "paid" ? "Paid" : "Due"}
                      </StatusPill>
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {timeAgo(order.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <OrderStatusChip status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/admin/orders/${order.publicId}`}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold text-forest hover:border-forest/30"
                      >
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        <Pagination
          basePath="/admin/orders"
          page={data.page}
          pages={data.pages}
          params={{ q: data.q || undefined, status: data.status || undefined }}
        />
      </SectionCard>
    </div>
  );
}
