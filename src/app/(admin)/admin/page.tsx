import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  CreditCard,
  IndianRupee,
  Package,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import {
  AdminStat,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { OrderStatusChip } from "@/components/order-status-chip";
import {
  getAdminOverview,
  getRecentAuthEvents,
  getStockAudits,
  getStoreAlerts,
} from "@/db/admin-queries";
import { formatINR, timeAgo } from "@/lib/utils";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview" };

export default async function AdminPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const [data, audits, alerts, authEvents] = await Promise.all([
    getAdminOverview(session.storeId),
    getStockAudits(session.storeId),
    getStoreAlerts(session.storeId),
    getRecentAuthEvents(session.storeId, 6),
  ]);

  const latestAudit = audits.find((audit) => audit.status === "completed");
  const openAudit = audits.find((audit) => audit.status === "open");
  const criticalAlerts = alerts.filter(
    (alert) => alert.severity === "critical",
  );
  const maxOrders = Math.max(1, ...data.days.map((day) => day.orders));

  return (
    <div>
      <PageHeader
        eyebrow={`Admin overview · ${session.storeName}`}
        title="The trust ledger."
        description="Orders, pickup value, freshness coverage, stock accuracy and every operational alert — generated from real staff and counter actions."
        actions={
          <>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
            >
              <ShoppingBag className="h-4 w-4" /> Orders
            </Link>
            <Link
              href="/staff/scan"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:border-forest/30"
            >
              <ScanLine className="h-4 w-4" /> Scanner
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Orders today"
          value={String(data.todayOrders.length)}
          hint={`${data.weekOrders.length} in 7 days`}
          icon={<ShoppingBag className="h-4 w-4" />}
          tone="forest"
          href="/admin/orders"
        />
        <AdminStat
          label="Pickup value today"
          value={formatINR(data.todayValue)}
          hint="Non-cancelled, pay at counter"
          icon={<IndianRupee className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Average basket"
          value={formatINR(data.averageBasket)}
          hint={`${data.paidOrderCount} paid orders`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Handover time"
          value={
            data.averageHandoverMinutes === null
              ? "—"
              : `${data.averageHandoverMinutes}m`
          }
          hint="Order placed → collected"
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="Freshness coverage"
          value={`${data.coverage}%`}
          hint={`${data.health.staleCount} items past window`}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="emerald"
          href="/admin/verification"
        />
        <AdminStat
          label="Live orders"
          value={String(data.liveOrders.length)}
          hint={`${data.readyOrders.length} ready at counter`}
          icon={<Package className="h-4 w-4" />}
          tone="sky"
          href="/admin/orders?status=ready"
        />
        <AdminStat
          label="Stock accuracy"
          value={latestAudit?.accuracy !== null ? `${latestAudit?.accuracy}%` : "—"}
          hint={
            latestAudit
              ? `${latestAudit.correctCount}/${latestAudit.checkedCount} correct`
              : "Run the first audit"
          }
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone={
            latestAudit && (latestAudit.accuracy ?? 0) >= 90
              ? "emerald"
              : "amber"
          }
          href={openAudit ? `/admin/audits/${openAudit.id}` : "/admin/audits"}
        />
        <AdminStat
          label="Critical alerts"
          value={String(criticalAlerts.length + data.health.outCount)}
          hint="Out of stock + stale"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="rose"
          href="/admin/alerts"
        />
      </div>

      {alerts.length > 0 ? (
        <SectionCard
          className="mt-5"
          title="Needs attention"
          description="Computed from live stock, verification windows, and counter state."
          action={
            <Link
              href="/admin/alerts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              All alerts <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-line/60">
            {alerts.slice(0, 4).map((alert) => (
              <li key={alert.id}>
                <Link
                  href={alert.href}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper/50"
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                      alert.severity === "critical"
                        ? "bg-rose-50 text-rose-600"
                        : alert.severity === "warning"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-sky-50 text-sky-700"
                    }`}
                  >
                    <BellRing className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">
                      {alert.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-muted">
                      {alert.detail}
                    </p>
                  </div>
                  <StatusPill
                    tone={
                      alert.severity === "critical"
                        ? "rose"
                        : alert.severity === "warning"
                          ? "amber"
                          : "sky"
                    }
                  >
                    {alert.severity}
                  </StatusPill>
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <SectionCard
          title="Orders · last 7 days"
          description="Pickup orders placed per day, with non-cancelled value."
          action={
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Open orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="flex h-44 items-end gap-2 px-5 pt-6">
            {data.days.map((day) => (
              <div
                key={day.iso}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[9px] font-semibold text-muted">
                  {day.orders}
                </span>
                <div className="flex h-28 w-full items-end rounded-lg bg-paper">
                  <div
                    className="w-full rounded-lg bg-forest/85 transition-all"
                    style={{
                      height: `${Math.max(4, (day.orders / maxOrders) * 100)}%`,
                    }}
                    title={`${day.orders} orders · ${formatINR(day.valuePaise)}`}
                  />
                </div>
                <span className="text-[9px] text-muted">{day.label}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-line/70 px-5 py-3 text-[10px] text-muted">
            <span>7-day value {formatINR(data.days.reduce((sum, day) => sum + day.valuePaise, 0))}</span>
            <span>{data.weekOrders.length} orders</span>
          </div>
        </SectionCard>

        <SectionCard
          title="Stock posture"
          description="What shoppers see right now."
          action={
            <Link
              href="/admin/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Inventory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-3 px-5 py-4">
            {[
              {
                label: "In stock",
                value: data.health.inCount,
                tone: "bg-emerald-500",
              },
              {
                label: "Few left",
                value: data.health.lowCount,
                tone: "bg-amber-500",
              },
              {
                label: "Out of stock",
                value: data.health.outCount,
                tone: "bg-rose-500",
              },
              {
                label: "Past check window",
                value: data.health.staleCount,
                tone: "bg-stone-400",
              },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">{row.label}</span>
                  <span className="font-semibold">{row.value}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className={`h-full rounded-full ${row.tone}`}
                    style={{
                      width: `${
                        data.health.total > 0
                          ? Math.round((row.value / data.health.total) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-line/70 px-5 py-3">
            {openAudit ? (
              <Link
                href={`/admin/audits/${openAudit.id}`}
                className="flex items-center justify-between gap-2 text-[11px] font-semibold text-forest hover:underline"
              >
                Finish stock audit · {openAudit.checkedCount}/{openAudit.sampleSize}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                href="/admin/audits"
                className="flex items-center justify-between gap-2 text-[11px] font-semibold text-forest hover:underline"
              >
                Run a 10-SKU accuracy audit
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        className="mt-5"
        title="Live pickup queue"
        description="Ready orders complete only through the verified scanner flow."
        action={
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
          >
            Open orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.liveOrders.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">
            Queue is clear. New pickup orders appear here immediately.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Order</th>
                  <th className="px-3 py-2.5 font-semibold">Customer</th>
                  <th className="px-3 py-2.5 font-semibold">Pickup</th>
                  <th className="px-3 py-2.5 font-semibold">Items</th>
                  <th className="px-3 py-2.5 font-semibold">Total</th>
                  <th className="px-3 py-2.5 font-semibold">Payment</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.liveOrders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${order.publicId}`}
                        className="font-mono text-[11px] font-semibold hover:text-forest"
                      >
                        {order.publicId}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{order.customerName}</td>
                    <td className="px-3 py-3 text-muted">
                      {order.pickupSlot ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-muted">{order.unitCount}</td>
                    <td className="px-3 py-3 font-medium">
                      {formatINR(order.totalPaise)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill
                        tone={order.paymentStatus === "paid" ? "emerald" : "amber"}
                      >
                        {order.paymentStatus === "paid" ? "Paid" : "Due"}
                      </StatusPill>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <OrderStatusChip status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <SectionCard
          title="Freshness verification"
          description="Aisles outside their confidence window."
          action={
            <Link
              href="/admin/verification"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Verify <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-line/60">
            {data.staleCategories.slice(0, 4).map((row) => (
              <li key={row.category.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-sm">
                  {row.category.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">{row.category.name}</p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {row.staleCount} items · last check{" "}
                    {timeAgo(row.lastWalk?.checkedAt)}
                  </p>
                </div>
                <Link
                  href={`/staff/walk/${row.category.slug}`}
                  className="text-[10px] font-semibold text-forest hover:underline"
                >
                  Walk
                </Link>
              </li>
            ))}
            {data.staleCategories.length === 0 ? (
              <li className="flex items-center gap-2 px-5 py-5 text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Every aisle is inside its
                freshness window.
              </li>
            ) : null}
          </ul>
        </SectionCard>

        <SectionCard
          title="Recent staff activity"
          description="Inventory edits, walks and sign-ins."
          action={
            <Link
              href="/admin/audit-log"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Audit log <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-line/60">
            {data.events.slice(0, 4).map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-sm">
                  {event.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{event.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-muted">
                    {event.oldState ?? "—"} → {event.newState} · {event.actor} ·{" "}
                    {timeAgo(event.createdAt)}
                  </p>
                </div>
              </li>
            ))}
            {authEvents.slice(0, 2).map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-muted">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">
                    {event.actorName ?? "Staff"} ·{" "}
                    {event.event.replaceAll("_", " ")}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-muted">
                    {event.detail ?? "Session event"} ·{" "}
                    {timeAgo(event.createdAt)}
                  </p>
                </div>
              </li>
            ))}
            {data.events.length === 0 && authEvents.length === 0 ? (
              <li className="px-5 py-5 text-xs text-muted">No activity yet.</li>
            ) : null}
          </ul>
        </SectionCard>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { href: "/admin/catalog", label: "Catalogue", icon: Package },
          { href: "/admin/inventory", label: "Inventory", icon: Boxes },
          { href: "/admin/audits", label: "Stock audits", icon: ClipboardCheck },
          {
            href: "/admin/orders?status=ready",
            label: "Ready orders",
            icon: CreditCard,
          },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-3.5 py-3 text-xs font-semibold text-forest transition-colors hover:border-forest/30 hover:bg-paper/50"
          >
            <link.icon className="h-4 w-4 text-leaf" /> {link.label}
            <ArrowUpRight className="ml-auto h-3 w-3 text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}
