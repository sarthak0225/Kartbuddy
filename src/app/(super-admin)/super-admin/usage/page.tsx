import Link from "next/link";
import {
  ArrowUpRight,
  IndianRupee,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { getPlatformUsage } from "@/db/super-admin-queries";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usage analytics" };

export default async function SuperAdminUsagePage() {
  const data = await getPlatformUsage(new Date(Date.now() - 7 * 86_400_000));
  const weekValue = data.perStore.reduce(
    (sum, store) => sum + store.recentValuePaise,
    0,
  );
  const maxOrders = Math.max(1, ...data.days.map((day) => day.orders));
  const activeStores = data.perStore.filter(
    (store) => store.recentOrders > 0,
  ).length;
  const nonCancelled = data.recentOrders.filter(
    (order) => order.status !== "cancelled",
  ).length;
  const averageBasket =
    nonCancelled > 0 ? Math.round(weekValue / nonCancelled) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Usage analytics"
        title="Where the network moves."
        description="Seven-day platform activity by branch: pickup volume, value, basket size and item throughput. Derived live from orders and order items."
        actions={
          <Link
            href="/super-admin/stores"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
          >
            <Store className="h-4 w-4" /> Branches
          </Link>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="7-day order value"
          value={formatINR(weekValue)}
          hint={`${data.sinceOrders} orders`}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="forest"
        />
        <AdminStat
          label="Average basket"
          value={formatINR(averageBasket)}
          hint="Non-cancelled this week"
          icon={<TrendingUp className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Units picked"
          value={String(data.units)}
          hint={`${data.itemRows} order lines`}
          icon={<Package className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Active branches"
          value={`${activeStores}/${data.perStore.length}`}
          hint="At least one order this week"
          icon={<Store className="h-4 w-4" />}
          tone="amber"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <SectionCard
          title="Orders per day"
          description="Last 7 days · all tenants."
        >
          <div className="flex h-48 items-end gap-2 px-5 pt-6">
            {data.days.map((day) => (
              <div
                key={day.iso}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[9px] font-semibold text-muted">
                  {day.orders}
                </span>
                <div className="flex h-32 w-full items-end rounded-lg bg-paper">
                  <div
                    className="w-full rounded-lg bg-forest/85"
                    style={{
                      height: `${Math.max(4, (day.orders / maxOrders) * 100)}%`,
                    }}
                    title={`${day.orders} orders · ${formatINR(day.valuePaise)}`}
                  />
                </div>
                <span className="text-[9px] text-muted">{day.label}</span>
                <span className="text-[8px] text-muted/70">
                  {formatINR(day.valuePaise)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-line/70 px-5 py-3 text-[10px] text-muted">
            Value includes non-cancelled pickup orders. Counter payment is
            confirmed separately by staff.
          </div>
        </SectionCard>

        <SectionCard title="Branch ranking" description="By 7-day order value.">
          {data.perStore.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-muted">
              No branches yet.
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {data.perStore.slice(0, 8).map((store, index) => (
                <li
                  key={store.storeId}
                  className="flex items-center gap-3 px-5 py-3"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-[10px] font-bold text-forest">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold">
                      {store.storeName}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      {store.orgName} · {store.recentOrders} orders
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold">
                    {formatINR(store.recentValuePaise)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        className="mt-5"
        title="Branch usage"
        description="Seven-day totals against lifetime store size."
      >
        {data.perStore.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No branch data."
              body="Onboard an organization and create a branch to see usage here."
              icon={<Store className="h-6 w-6" />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Branch</th>
                  <th className="px-3 py-2.5 font-semibold">Organisation</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold">7d orders</th>
                  <th className="px-3 py-2.5 font-semibold">7d value</th>
                  <th className="px-3 py-2.5 font-semibold">Avg basket</th>
                  <th className="px-3 py-2.5 font-semibold">SKUs</th>
                  <th className="px-5 py-2.5 text-right font-semibold">
                    Lifetime
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.perStore.map((store) => (
                  <tr key={store.storeId} className="hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <Link
                        href={`/super-admin/stores?q=${encodeURIComponent(store.storeName)}`}
                        className="font-semibold hover:text-forest"
                      >
                        {store.storeName}
                      </Link>
                      <p className="text-[10px] text-muted">
                        {store.locality}, {store.city}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-muted">
                      <Link
                        href={`/super-admin/organizations/${store.orgId}`}
                        className="hover:text-forest hover:underline"
                      >
                        {store.orgName}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill tone={store.isActive ? "emerald" : "rose"}>
                        {store.isActive ? "Live" : "Suspended"}
                      </StatusPill>
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {store.recentOrders}
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {formatINR(store.recentValuePaise)}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {formatINR(store.averageBasket)}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {store.productCount}
                    </td>
                    <td className="px-5 py-3 text-right text-[10px] text-muted">
                      {store.orderCount} orders ·{" "}
                      {formatINR(store.orderValuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        className="mt-5"
        title="Latest orders"
        description="Newest 25 across the network."
        action={
          <Link
            href="/super-admin/audit"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
          >
            Audit <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.recentOrders.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-muted">
            No orders yet.
          </p>
        ) : (
          <ul className="divide-y divide-line/60">
            {data.recentOrders.map((order) => (
              <li
                key={order.publicId}
                className="flex flex-wrap items-center gap-2 px-5 py-2.5 text-[11px]"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-leaf" />
                <span className="font-mono font-semibold">{order.publicId}</span>
                <span className="truncate text-muted">
                  {order.customerName} · {order.orgName} · {order.storeName}
                </span>
                <span className="ml-auto font-semibold">
                  {formatINR(order.totalPaise)}
                </span>
                <StatusPill
                  tone={
                    order.status === "completed"
                      ? "emerald"
                      : order.status === "cancelled"
                        ? "rose"
                        : "amber"
                  }
                >
                  {order.status}
                </StatusPill>
                <span className="w-16 text-right text-[10px] text-muted">
                  {timeAgo(order.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
