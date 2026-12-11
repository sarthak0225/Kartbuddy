import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  LifeBuoy,
  Search,
  Store,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { OrganizationCreateForm } from "@/components/super-admin-forms";
import { getPlatformOrgs } from "@/db/super-admin-queries";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Organizations" };

export default async function SuperAdminOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const all = await getPlatformOrgs();
  const q = params.q?.trim().toLowerCase() ?? "";
  const orgs = q
    ? all.filter((row) =>
        `${row.org.name} ${row.org.contactName ?? ""} ${row.org.contactEmail ?? ""}`
          .toLowerCase()
          .includes(q),
      )
    : all;

  const totalBranches = all.reduce((sum, row) => sum + row.storeCount, 0);
  const totalAccounts = all.reduce((sum, row) => sum + row.accountCount, 0);
  const openSupport = all.reduce((sum, row) => sum + row.openSupport, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Tenants"
        title="Organizations."
        description="Every retail group, its branches, seats and subscription. Onboarding creates the tenant; branches are added per organisation."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Organizations"
          value={String(all.length)}
          hint="Across the network"
          icon={<Building2 className="h-4 w-4" />}
        />
        <AdminStat
          label="Branches"
          value={String(totalBranches)}
          hint="All tenant stores"
          icon={<Store className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Accounts"
          value={String(totalAccounts)}
          hint="Store & platform users"
          icon={<Building2 className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Open support"
          value={String(openSupport)}
          hint="Across tenants"
          icon={<LifeBuoy className="h-4 w-4" />}
          tone={openSupport > 0 ? "amber" : "emerald"}
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <SectionCard
          title="Tenant directory"
          description={`${orgs.length} organization${orgs.length === 1 ? "" : "s"} shown`}
        >
          <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
            <label className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                name="q"
                defaultValue={params.q ?? ""}
                placeholder="Search organisation, contact or email"
                className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
            >
              Search
            </button>
            {params.q ? (
              <Link
                href="/super-admin/organizations"
                className="text-[11px] font-semibold text-muted hover:text-forest"
              >
                Clear
              </Link>
            ) : null}
          </form>

          {orgs.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No organizations match."
                body="Try a different search, or onboard the first tenant from the form alongside."
                icon={<Building2 className="h-6 w-6" />}
              />
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {orgs.map((row) => (
                <li key={row.org.id}>
                  <Link
                    href={`/super-admin/organizations/${row.org.id}`}
                    className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-paper/40"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper font-display text-sm font-semibold text-forest">
                      {row.org.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold">{row.org.name}</p>
                        <StatusPill tone="forest">{row.org.plan}</StatusPill>
                        <StatusPill
                          tone={
                            row.org.subscriptionStatus === "active"
                              ? "emerald"
                              : row.org.subscriptionStatus === "cancelled"
                                ? "stone"
                                : "amber"
                          }
                        >
                          {row.org.subscriptionStatus}
                        </StatusPill>
                        {row.openSupport > 0 ? (
                          <StatusPill tone="sky">
                            {row.openSupport} support
                          </StatusPill>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {row.org.contactName ?? "No contact"} ·{" "}
                        {row.org.contactEmail ?? "no email"} ·{" "}
                        {row.org.contactPhone ?? "no phone"}
                      </p>
                      <p className="mt-1 text-[10px] text-muted">
                        {row.activeStoreCount}/{row.storeCount} branches live ·{" "}
                        {row.accountCount} accounts · {row.orderCount} orders ·{" "}
                        {formatINR(row.orderValuePaise)} value
                        {row.lastOrderAt
                          ? ` · last order ${timeAgo(new Date(row.lastOrderAt))}`
                          : ""}
                      </p>
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Onboard organisation"
          description="Creates a trial tenant and audit entry."
        >
          <OrganizationCreateForm />
        </SectionCard>
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-cream/70 px-4 py-3 text-[10px] leading-relaxed text-muted">
        <span className="font-semibold text-ink">Architecture:</span> an
        organisation owns branches; users are scoped to one branch and one org.
        Branch suspension revokes its sessions immediately. Plan changes are
        audited in the system log.
      </div>
    </div>
  );
}
