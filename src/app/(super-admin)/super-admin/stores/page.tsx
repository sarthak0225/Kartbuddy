import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CircleSlash,
  Filter,
  MapPin,
  Package,
  Search,
  Store,
  Users,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { ConfirmSubmit } from "@/components/admin/submit-buttons";
import { updateStoreStatusAction } from "@/app/(super-admin)/super-admin/actions";
import { getPlatformStores } from "@/db/super-admin-queries";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Branches" };

export default async function SuperAdminStoresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const all = await getPlatformStores();
  const q = params.q?.trim().toLowerCase() ?? "";
  const status = params.status === "suspended" ? "suspended" : params.status === "active" ? "active" : "all";
  const stores = all.filter((store) => {
    if (status === "active" && !store.isActive) return false;
    if (status === "suspended" && store.isActive) return false;
    if (
      q &&
      !`${store.storeName} ${store.orgName} ${store.locality} ${store.city}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    return true;
  });

  const totalValue = all.reduce((sum, store) => sum + store.orderValuePaise, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Network branches"
        title="Every checkout counter."
        description="Activate or suspend a branch across any tenant. Suspension revokes staff sessions immediately and hides checkout."
        actions={
          <Link
            href="/super-admin/organizations"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
          >
            <Building2 className="h-4 w-4" /> Organizations
          </Link>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Branches"
          value={String(all.length)}
          hint="All tenants"
          icon={<Store className="h-4 w-4" />}
        />
        <AdminStat
          label="Live"
          value={String(all.filter((store) => store.isActive).length)}
          hint="Accepting orders"
          icon={<Store className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Suspended"
          value={String(all.filter((store) => !store.isActive).length)}
          hint="Sessions revoked"
          icon={<CircleSlash className="h-4 w-4" />}
          tone={all.some((store) => !store.isActive) ? "rose" : "stone"}
        />
        <AdminStat
          label="Network order value"
          value={formatINR(totalValue)}
          hint="Non-cancelled"
          icon={<Package className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Branches"
        description={`${stores.length} of ${all.length} shown`}
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Search branch, organisation or locality"
              className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
            />
          </label>
          <label className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <select
              name="status"
              defaultValue={status}
              className="rounded-xl border border-line bg-cream py-2 pl-8 pr-7 text-xs outline-none focus:border-forest/40"
            >
              <option value="all">All statuses</option>
              <option value="active">Live only</option>
              <option value="suspended">Suspended only</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
          >
            Apply
          </button>
          {params.q || params.status ? (
            <Link
              href="/super-admin/stores"
              className="text-[11px] font-semibold text-muted hover:text-forest"
            >
              Clear
            </Link>
          ) : null}
        </form>

        {stores.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No branches match."
              body="Try a different search or status filter. Create branches from an organisation page."
              icon={<Store className="h-6 w-6" />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {stores.map((store) => (
              <li key={store.storeId} className="px-5 py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      store.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    <Store className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold">{store.storeName}</p>
                      <StatusPill tone={store.isActive ? "emerald" : "rose"}>
                        {store.isActive ? "Live" : "Suspended"}
                      </StatusPill>
                      <StatusPill tone="forest">{store.orgPlan}</StatusPill>
                      {store.openSupport > 0 ? (
                        <StatusPill tone="amber">
                          {store.openSupport} support
                        </StatusPill>
                      ) : null}
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted">
                      <Link
                        href={`/super-admin/organizations/${store.orgId}`}
                        className="font-medium text-forest hover:underline"
                      >
                        {store.orgName}
                      </Link>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {store.locality},{" "}
                        {store.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3 w-3" /> {store.productCount} SKUs
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> {store.staffCount} staff
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] text-muted">
                      {store.orderCount} orders ·{" "}
                      {formatINR(store.orderValuePaise)} value
                      {store.lastOrderAt
                        ? ` · last order ${timeAgo(new Date(store.lastOrderAt))}`
                        : " · no orders yet"}
                      {store.suspendedReason
                        ? ` · ${store.suspendedReason}`
                        : ""}
                    </p>
                  </div>
                  <Link
                    href={`/super-admin/organizations/${store.orgId}`}
                    className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1.5 text-[10px] font-semibold text-forest hover:border-forest/30"
                  >
                    Tenant <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>

                {store.isActive ? (
                  <form
                    action={updateStoreStatusAction}
                    className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-paper/50 px-2.5 py-2"
                  >
                    <input type="hidden" name="storeId" value={store.storeId} />
                    <input type="hidden" name="isActive" value="off" />
                    <input
                      name="reason"
                      maxLength={240}
                      placeholder="Suspension reason (required)"
                      required
                      className="min-w-[200px] flex-1 rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                    />
                    <ConfirmSubmit
                      message={`Suspend ${store.storeName}? Every session at this branch will be revoked.`}
                      pendingLabel="Suspending…"
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      <CircleSlash className="h-3 w-3" /> Suspend branch
                    </ConfirmSubmit>
                  </form>
                ) : (
                  <form
                    action={updateStoreStatusAction}
                    className="mt-2 flex items-center gap-2 rounded-xl bg-paper/50 px-2.5 py-2"
                  >
                    <input type="hidden" name="storeId" value={store.storeId} />
                    <input type="hidden" name="isActive" value="on" />
                    <ConfirmSubmit
                      message={`Reactivate ${store.storeName}? Staff can sign in again.`}
                      pendingLabel="Reactivating…"
                      className="rounded-full bg-forest px-2.5 py-1.5 text-[10px] font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                    >
                      Reactivate branch
                    </ConfirmSubmit>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
