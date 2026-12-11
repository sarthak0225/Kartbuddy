import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  AdminStat,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/admin/submit-buttons";
import { updateOrgSubscriptionAction } from "@/app/(super-admin)/super-admin/actions";
import { getPlatformOrgs } from "@/db/super-admin-queries";
import {
  planCatalog,
  subscriptionLabels,
  subscriptionStatuses,
} from "@/lib/plans";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plans & billing" };

export default async function SuperAdminPlansPage() {
  const orgs = await getPlatformOrgs();
  const active = orgs.filter(
    (row) => row.org.subscriptionStatus === "active",
  ).length;
  const trials = orgs.filter((row) => row.org.subscriptionStatus === "trial").length;
  const pastDue = orgs.filter(
    (row) => row.org.subscriptionStatus === "past_due",
  ).length;
  const networkValue = orgs.reduce(
    (sum, row) => sum + row.orderValuePaise,
    0,
  );

  return (
    <div>
      <PageHeader
        eyebrow="Revenue architecture"
        title="Plans, seats, subscriptions."
        description="Plan definitions are catalogue-driven. Tenant subscription state, seat limits and feature access are stored per organisation and audited on every change."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Active subscriptions"
          value={String(active)}
          hint={`${trials} trials`}
          icon={<CreditCard className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Past due"
          value={String(pastDue)}
          hint={pastDue > 0 ? "Needs follow-up" : "All clear"}
          icon={<Wallet className="h-4 w-4" />}
          tone={pastDue > 0 ? "rose" : "stone"}
        />
        <AdminStat
          label="Tenants"
          value={String(orgs.length)}
          hint="Across all plans"
          icon={<Landmark className="h-4 w-4" />}
          tone="forest"
        />
        <AdminStat
          label="Network order value"
          value={formatINR(networkValue)}
          hint="Non-cancelled, all time"
          icon={<Wallet className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {planCatalog.map((plan) => {
          const count = orgs.filter((row) => row.org.plan === plan.id).length;
          return (
            <div
              key={plan.id}
              className="flex flex-col rounded-3xl border border-line bg-cream p-5"
            >
              <span
                className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] ${plan.tone}`}
              >
                {plan.name}
              </span>
              <p className="mt-3 font-display text-2xl font-semibold">
                {plan.price}
              </p>
              <p className="text-[10px] text-muted">{plan.cadence}</p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {plan.tagline}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                <StatusPill tone="stone">{plan.seats}</StatusPill>
                <StatusPill tone="stone">{plan.branches}</StatusPill>
              </div>
              <ul className="mt-3 flex-1 space-y-1.5">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted"
                  >
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                    {feature}
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-line/60 pt-2 text-[10px] font-semibold text-forest">
                {count} tenant{count === 1 ? "" : "s"}
              </p>
            </div>
          );
        })}
      </div>

      <SectionCard
        className="mt-5"
        title="Tenant subscriptions"
        description="Quick changes are audited. Payment collection is not integrated in the pilot."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Organisation</th>
                <th className="px-3 py-2.5 font-semibold">Usage</th>
                <th className="px-3 py-2.5 font-semibold">Plan</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Seats</th>
                <th className="px-5 py-2.5 text-right font-semibold">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {orgs.map((row) => (
                <tr key={row.org.id}>
                  <td className="px-5 py-3">
                    <Link
                      href={`/super-admin/organizations/${row.org.id}`}
                      className="font-semibold hover:text-forest"
                    >
                      {row.org.name}
                    </Link>
                    <p className="text-[10px] text-muted">
                      {row.activeStoreCount}/{row.storeCount} branches ·{" "}
                      {formatINR(row.orderValuePaise)}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-[10px] text-muted">
                    {row.accountCount} accounts
                    <br />
                    {row.orderCount} orders
                  </td>
                  <td colSpan={4} className="px-3 py-3">
                    <form
                      action={updateOrgSubscriptionAction}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <input type="hidden" name="orgId" value={row.org.id} />
                      <select
                        name="plan"
                        defaultValue={row.org.plan}
                        aria-label={`Plan for ${row.org.name}`}
                        className="rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                      >
                        {planCatalog.map((plan) => (
                          <option key={plan.id} value={plan.id}>
                            {plan.name}
                          </option>
                        ))}
                      </select>
                      <select
                        name="subscriptionStatus"
                        defaultValue={row.org.subscriptionStatus}
                        aria-label={`Subscription status for ${row.org.name}`}
                        className="rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                      >
                        {subscriptionStatuses.map((status) => (
                          <option key={status} value={status}>
                            {subscriptionLabels[status]}
                          </option>
                        ))}
                      </select>
                      <input
                        name="seatsLimit"
                        type="number"
                        min="1"
                        max="500"
                        defaultValue={row.org.seatsLimit}
                        aria-label={`Seat limit for ${row.org.name}`}
                        className="w-16 rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                      />
                      <SubmitButton
                        pendingLabel="…"
                        className="rounded-lg bg-forest px-2.5 py-1.5 text-[10px] font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                      >
                        Save
                      </SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <SectionCard title="Billing architecture">
          <div className="space-y-2.5 px-5 py-4 text-[11px] leading-relaxed text-muted">
            <p>
              Each organisation stores plan, subscription status and seat limit.
              Branch count and usage are derived live, so a plan can be checked
              against actual usage without a billing ledger.
            </p>
            <p>
              A production deployment would map{" "}
              <code className="rounded bg-paper px-1">plan</code> to a payment
              provider price ID and reconcile webhooks into{" "}
              <code className="rounded bg-paper px-1">subscription_status</code>.
              The UI already separates plan assignment from payment collection.
            </p>
            <p className="flex items-start gap-2">
              <Landmark className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" />
              No card data touches this app. No paid integration is enabled in
              the pilot.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Super-admin controls">
          <ul className="divide-y divide-line/60 text-[11px]">
            {[
              {
                title: "Organization onboarding",
                body: "Create tenants, set trial plan and contacts.",
                href: "/super-admin/organizations",
              },
              {
                title: "Branch lifecycle",
                body: "Create, suspend and reactivate stores.",
                href: "/super-admin/stores",
              },
              {
                title: "Support queue",
                body: "Resolve requests raised by tenant admins.",
                href: "/super-admin/support",
              },
              {
                title: "System audit",
                body: "Every platform action is attributed and timestamped.",
                href: "/super-admin/audit",
              },
            ].map((row) => (
              <li key={row.href}>
                <Link
                  href={row.href}
                  className="flex items-center gap-2 px-5 py-3 transition-colors hover:bg-paper/40"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-leaf" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{row.title}</span>
                    <span className="block text-[10px] text-muted">
                      {row.body}
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
