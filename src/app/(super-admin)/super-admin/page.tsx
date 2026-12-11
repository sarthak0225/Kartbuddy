import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  LifeBuoy,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AdminStat,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import {
  getPlatformAudit,
  getPlatformOrgs,
  getPlatformSummary,
} from "@/db/super-admin-queries";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview" };

export default async function SuperAdminOverviewPage() {
  const [summary, audit, tenants] = await Promise.all([
    getPlatformSummary(),
    getPlatformAudit(8),
    getPlatformOrgs(),
  ]);

  const storeById = new Map(summary.stores.map((store) => [store.id, store]));
  const orgById = new Map(summary.orgs.map((org) => [org.id, org]));
  const days = [] as {
    label: string;
    iso: string;
    orders: number;
    valuePaise: number;
  }[];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const dayOrders = summary.orders.filter(
      (order) => order.createdAt >= day && order.createdAt < next,
    );
    days.push({
      label: day.toLocaleDateString("en-IN", { weekday: "short" }),
      iso: day.toISOString().slice(0, 10),
      orders: dayOrders.length,
      valuePaise: dayOrders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + order.totalPaise, 0),
    });
  }
  const maxOrders = Math.max(1, ...days.map((day) => day.orders));
  const openSupport = summary.support
    .filter((request) => request.status !== "resolved")
    .slice(0, 4);
  const suspended = summary.stores.filter((store) => !store.isActive);

  return (
    <div>
      <PageHeader
        eyebrow="Platform overview"
        title="Every tenant, one picture."
        description="Organisations, branches, usage, billing state and platform trust signals — scoped across the Kartbuddy network."
        actions={
          <>
            <Link
              href="/super-admin/usage"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              <TrendingUp className="h-4 w-4" /> Usage
            </Link>
            <Link
              href="/super-admin/organizations"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              <Plus className="h-4 w-4" /> Onboard org
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Organizations"
          value={String(summary.orgCount)}
          hint={`${summary.trialOrgs} on trial`}
          icon={<Building2 className="h-4 w-4" />}
          href="/super-admin/organizations"
        />
        <AdminStat
          label="Active branches"
          value={`${summary.activeStores}/${summary.storeCount}`}
          hint={`${summary.suspendedStores} suspended`}
          icon={<Store className="h-4 w-4" />}
          tone="emerald"
          href="/super-admin/stores"
        />
        <AdminStat
          label="Orders today"
          value={String(summary.ordersToday)}
          hint={`${summary.ordersThisWeek} in 7 days`}
          icon={<ShoppingBag className="h-4 w-4" />}
          tone="sky"
          href="/super-admin/usage"
        />
        <AdminStat
          label="Network GMV"
          value={formatINR(summary.gmvPaise)}
          hint={`${summary.paidOrders} paid orders`}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="forest"
        />
        <AdminStat
          label="Staff accounts"
          value={String(summary.accountCount)}
          hint={`${summary.staffCount} staff records`}
          icon={<Users className="h-4 w-4" />}
          tone="stone"
        />
        <AdminStat
          label="Active sessions"
          value={String(summary.activeSessions)}
          hint="Unexpired"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Open support"
          value={String(summary.openSupport)}
          hint={`${summary.supportTotal} lifetime`}
          icon={<LifeBuoy className="h-4 w-4" />}
          tone={summary.openSupport > 0 ? "amber" : "emerald"}
          href="/super-admin/support"
        />
        <AdminStat
          label="Suspended branches"
          value={String(summary.suspendedStores)}
          hint="Access revoked"
          icon={<Activity className="h-4 w-4" />}
          tone={summary.suspendedStores > 0 ? "rose" : "stone"}
          href="/super-admin/stores?status=suspended"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <SectionCard
          title="Network orders · last 7 days"
          description="All tenants, non-cancelled value."
          action={
            <Link
              href="/super-admin/usage"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="flex h-44 items-end gap-2 px-5 pt-6">
            {days.map((day) => (
              <div
                key={day.iso}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[9px] font-semibold text-muted">
                  {day.orders}
                </span>
                <div className="flex h-28 w-full items-end rounded-lg bg-paper">
                  <div
                    className="w-full rounded-lg bg-forest/85"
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
            <span>
              7-day value{" "}
              {formatINR(days.reduce((sum, day) => sum + day.valuePaise, 0))}
            </span>
            <span>{summary.orderCount} orders all time</span>
          </div>
        </SectionCard>

        <SectionCard
          title="Support queue"
          description="Requests raised from store admin."
          action={
            <Link
              href="/super-admin/support"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Open <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {openSupport.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" />
              <p className="mt-2 text-xs font-semibold">Queue is clear.</p>
              <p className="mt-1 text-[10px] text-muted">
                No unresolved tenant requests.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {openSupport.map((request) => {
                const store = request.storeId
                  ? storeById.get(request.storeId)
                  : null;
                const org = orgById.get(request.orgId);
                return (
                  <li key={request.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-semibold">
                        {request.subject}
                      </p>
                      <StatusPill
                        tone={
                          request.priority === "high"
                            ? "rose"
                            : request.priority === "low"
                              ? "stone"
                              : "amber"
                        }
                      >
                        {request.priority}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {org?.name ?? "Unknown org"}
                      {store ? ` · ${store.name}` : ""} ·{" "}
                      {timeAgo(request.createdAt)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <SectionCard
          title="Tenants"
          description="Store count, usage and subscription state."
          action={
            <Link
              href="/super-admin/organizations"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              All organizations <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Organisation</th>
                  <th className="px-3 py-2.5 font-semibold">Branches</th>
                  <th className="px-3 py-2.5 font-semibold">Accounts</th>
                  <th className="px-3 py-2.5 font-semibold">Subscription</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {tenants.map((tenant) => {
                  const org = tenant.org;
                  return (
                    <tr key={org.id} className="hover:bg-paper/40">
                      <td className="px-5 py-3">
                        <Link
                          href={`/super-admin/organizations/${org.id}`}
                          className="font-semibold hover:text-forest"
                        >
                          {org.name}
                        </Link>
                        <p className="text-[10px] text-muted">
                          {org.contactName ?? "No contact"} ·{" "}
                          {org.contactEmail ?? "no email"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-muted">
                        {tenant.activeStoreCount}/{tenant.storeCount} live
                      </td>
                      <td className="px-3 py-3 text-muted">
                        {tenant.accountCount}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusPill tone="forest">{org.plan}</StatusPill>
                          <StatusPill
                            tone={
                              org.subscriptionStatus === "active"
                                ? "emerald"
                                : org.subscriptionStatus === "cancelled"
                                  ? "stone"
                                  : "amber"
                            }
                          >
                            {org.subscriptionStatus}
                          </StatusPill>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/super-admin/organizations/${org.id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold text-forest hover:border-forest/30"
                        >
                          Manage <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Recent platform activity"
          description="Access, orders and support."
          action={
            <Link
              href="/super-admin/audit"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Audit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-line/60">
            {audit.map((entry) => (
              <li key={entry.id} className="px-5 py-2.5">
                <p className="truncate text-[11px] font-semibold">
                  {entry.title}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-muted">
                  {entry.orgName ?? "Platform"} · {entry.actor} ·{" "}
                  {timeAgo(entry.at)}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {suspended.length > 0 ? (
        <div className="mt-5 rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-rose-900">
            <Store className="h-4 w-4" /> Suspended branches need review
          </p>
          <ul className="mt-2 space-y-1">
            {suspended.map((store) => (
              <li
                key={store.id}
                className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-rose-800"
              >
                <span>
                  {store.name} · {store.locality}{" "}
                  {store.suspendedReason ? `· ${store.suspendedReason}` : ""}
                </span>
                <Link
                  href="/super-admin/stores?status=suspended"
                  className="font-semibold underline"
                >
                  Review
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-5 grid gap-2 sm:grid-cols-3">
        {[
          {
            href: "/super-admin/plans",
            label: "Plans & billing",
            icon: CreditCard,
          },
          {
            href: "/super-admin/health",
            label: "Platform health",
            icon: Activity,
          },
          {
            href: "/super-admin/stores",
            label: "All branches",
            icon: Store,
          },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-4 py-3 text-xs font-semibold text-forest hover:border-forest/30"
          >
            <link.icon className="h-4 w-4 text-leaf" /> {link.label}
            <ArrowUpRight className="ml-auto h-3 w-3 text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}
