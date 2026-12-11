import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleSlash,
  CreditCard,
  LifeBuoy,
  Store,
  Users,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { ConfirmSubmit } from "@/components/admin/submit-buttons";
import { BranchCreateForm } from "@/components/super-admin-forms";
import {
  updateOrgSubscriptionAction,
  updateStoreStatusAction,
} from "@/app/(super-admin)/super-admin/actions";
import { getPlatformOrg } from "@/db/super-admin-queries";
import {
  planCatalog,
  planFeatures,
  subscriptionLabels,
  subscriptionStatuses,
} from "@/lib/plans";
import { formatDate, formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SuperAdminOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; branch?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await getPlatformOrg(id);
  if (!data) notFound();

  const { org, stores, accounts, support } = data;
  const activeStores = stores.filter((store) => store.isActive);
  const orderValue = stores.reduce(
    (sum, store) => sum + store.orderValuePaise,
    0,
  );
  const orderCount = stores.reduce((sum, store) => sum + store.orderCount, 0);
  const openSupport = support.filter((row) => row.status !== "resolved").length;
  const features = planFeatures(org.plan);
  const planRow = planCatalog.find((plan) => plan.id === org.plan);

  return (
    <div>
      <Link
        href="/super-admin/organizations"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Organizations
      </Link>

      <div className="mt-3">
        <PageHeader
          eyebrow={`Tenant · ${org.plan}`}
          title={org.name}
          description={`${org.contactName ?? "No billing contact"} · ${org.contactEmail ?? "no email"} · ${org.contactPhone ?? "no phone"}`}
          actions={
            <>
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
              <Link
                href="/super-admin/plans"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
              >
                <CreditCard className="h-4 w-4" /> Plans
              </Link>
            </>
          }
        />
      </div>

      {query.created ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Organisation onboarded. Add its
          first branch below.
        </p>
      ) : null}
      {query.branch ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Branch created and ready for
          staff accounts.
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-line bg-cream p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Branches
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {activeStores.length}/{stores.length}
          </p>
          <p className="text-[10px] text-muted">live</p>
        </div>
        <div className="rounded-3xl border border-line bg-cream p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Accounts
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {accounts.length}
          </p>
          <p className="text-[10px] text-muted">{org.seatsLimit} seats included</p>
        </div>
        <div className="rounded-3xl border border-line bg-cream p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Orders
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">{orderCount}</p>
          <p className="text-[10px] text-muted">{formatINR(orderValue)} value</p>
        </div>
        <div className="rounded-3xl border border-line bg-cream p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Support
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {openSupport}
          </p>
          <p className="text-[10px] text-muted">{support.length} lifetime</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <div className="space-y-4">
          <SectionCard
            title="Branches"
            description="Suspension is immediate and revokes every session at that branch."
          >
            {stores.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Store className="mx-auto h-6 w-6 text-leaf" />
                <p className="mt-2 text-xs font-semibold">No branches yet.</p>
                <p className="mt-1 text-[11px] text-muted">
                  Add the first branch to start onboarding staff.
                </p>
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
                          <p className="text-xs font-semibold">
                            {store.storeName}
                          </p>
                          <StatusPill
                            tone={store.isActive ? "emerald" : "rose"}
                          >
                            {store.isActive ? "Live" : "Suspended"}
                          </StatusPill>
                        </div>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {store.locality}, {store.city} · {store.productCount}{" "}
                          SKUs · {store.staffCount} staff · {store.orderCount}{" "}
                          orders · {formatINR(store.orderValuePaise)}
                        </p>
                        <p className="mt-1 text-[10px] text-muted">
                          Created {formatDate(store.createdAt)}
                          {store.lastOrderAt
                            ? ` · last order ${timeAgo(new Date(store.lastOrderAt))}`
                            : " · no orders yet"}
                          {store.suspendedReason
                            ? ` · ${store.suspendedReason}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/super-admin/stores?q=${encodeURIComponent(store.storeName)}`}
                          className="rounded-full border border-line px-2.5 py-1.5 text-[10px] font-semibold text-forest hover:border-forest/30"
                        >
                          Manage
                        </Link>
                        <Link
                          href="/shop"
                          className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1.5 text-[10px] font-semibold text-muted hover:text-forest"
                        >
                          Shop <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>

                    {store.isActive ? (
                      <form
                        action={updateStoreStatusAction}
                        className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-paper/50 px-2.5 py-2"
                      >
                        <input
                          type="hidden"
                          name="storeId"
                          value={store.storeId}
                        />
                        <input type="hidden" name="isActive" value="off" />
                        <input
                          name="reason"
                          maxLength={240}
                          placeholder="Suspension reason (required)"
                          required
                          className="min-w-[180px] flex-1 rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                        />
                        <ConfirmSubmit
                          message={`Suspend ${store.storeName}? All its staff sessions will be revoked.`}
                          pendingLabel="Suspending…"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                        >
                          <CircleSlash className="h-3 w-3" /> Suspend
                        </ConfirmSubmit>
                      </form>
                    ) : (
                      <form
                        action={updateStoreStatusAction}
                        className="mt-2 flex items-center gap-2 rounded-xl bg-paper/50 px-2.5 py-2"
                      >
                        <input
                          type="hidden"
                          name="storeId"
                          value={store.storeId}
                        />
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

          <SectionCard
            title="Accounts"
            description="Store-scoped staff accounts linked to this organisation."
          >
            {accounts.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-muted">
                No accounts yet. Staff accounts are created in the store seed or
                a future invitation flow.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Name</th>
                      <th className="px-3 py-2.5 font-semibold">Role</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-3 py-2.5 font-semibold">Last sign-in</th>
                      <th className="px-5 py-2.5 text-right font-semibold">
                        Branch
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {accounts.map((account) => {
                      const store = stores.find(
                        (row) => row.storeId === account.storeId,
                      );
                      return (
                        <tr key={account.id}>
                          <td className="px-5 py-2.5 font-medium">
                            {account.name}
                          </td>
                          <td className="px-3 py-2.5 text-muted">
                            {account.role}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusPill
                              tone={account.isActive ? "emerald" : "stone"}
                            >
                              {account.isActive ? "Active" : "Paused"}
                            </StatusPill>
                          </td>
                          <td className="px-3 py-2.5 text-[10px] text-muted">
                            {account.lastLoginAt
                              ? timeAgo(account.lastLoginAt)
                              : "Never"}
                          </td>
                          <td className="px-5 py-2.5 text-right text-[10px] text-muted">
                            {store?.storeName ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Support history"
            description="Tenant-raised requests."
          >
            {support.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-muted">
                No support requests from this organisation.
              </p>
            ) : (
              <ul className="divide-y divide-line/60">
                {support.map((request) => (
                  <li key={request.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-semibold">
                        {request.subject}
                      </p>
                      <StatusPill
                        tone={
                          request.status === "resolved"
                            ? "emerald"
                            : request.status === "in_progress"
                              ? "sky"
                              : "amber"
                        }
                      >
                        {request.status.replaceAll("_", " ")}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-muted">
                      {request.body}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted/80">
                      {request.createdBy} · {timeAgo(request.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard
            title="Subscription"
            description="Plan and seat controls."
          >
            <form
              action={updateOrgSubscriptionAction}
              className="space-y-3 px-5 py-4"
            >
              <input type="hidden" name="orgId" value={org.id} />
              <div>
                <label
                  htmlFor="plan"
                  className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted"
                >
                  Plan
                </label>
                <select
                  id="plan"
                  name="plan"
                  defaultValue={org.plan}
                  className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
                >
                  {planCatalog.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} · {plan.price}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="subscriptionStatus"
                  className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted"
                >
                  Subscription status
                </label>
                <select
                  id="subscriptionStatus"
                  name="subscriptionStatus"
                  defaultValue={org.subscriptionStatus}
                  className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
                >
                  {subscriptionStatuses.map((status) => (
                    <option key={status} value={status}>
                      {subscriptionLabels[status]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="seatsLimit"
                  className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted"
                >
                  Seat limit
                </label>
                <input
                  id="seatsLimit"
                  name="seatsLimit"
                  type="number"
                  min="1"
                  max="500"
                  defaultValue={org.seatsLimit}
                  className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream hover:bg-leaf"
              >
                Update subscription
              </button>
              <p className="text-[10px] leading-relaxed text-muted">
                Seat limits are enforced on account creation in the production
                auth flow. The pilot seeds fixed accounts.
              </p>
            </form>
          </SectionCard>

          <SectionCard
            title="Feature access"
            description={`Included in ${planRow?.name ?? org.plan}.`}
          >
            <ul className="space-y-2 px-5 py-4 text-[11px]">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="leading-relaxed text-muted">{feature}</span>
                </li>
              ))}
              <li className="flex items-start gap-2 border-t border-line/60 pt-2">
                <LifeBuoy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
                <span className="leading-relaxed text-muted">
                  Support status is tracked in the{" "}
                  <Link
                    href="/super-admin/support"
                    className="font-semibold text-forest hover:underline"
                  >
                    platform queue
                  </Link>
                  .
                </span>
              </li>
            </ul>
          </SectionCard>

          <SectionCard title="Internal notes">
            <p className="px-5 py-4 text-[11px] leading-relaxed text-muted">
              {org.notes ?? "No notes recorded for this tenant."}
            </p>
            <p className="border-t border-line/70 px-5 py-3 text-[10px] text-muted">
              Onboarded {formatDate(org.createdAt)} · {org.id}
            </p>
          </SectionCard>

          <SectionCard
            title="Add a branch"
            description="Store-scoped, starts empty."
          >
            <BranchCreateForm orgId={org.id} />
          </SectionCard>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-muted">
        <Users className="h-3.5 w-3.5" /> {accounts.length} accounts ·{" "}
        {org.seatsLimit} seats ·{" "}
        <Building2 className="h-3.5 w-3.5" /> {stores.length} branches
      </div>
    </div>
  );
}
