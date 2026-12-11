import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import {
  ArrowUpRight,
  CircleSlash,
  ExternalLink,
  LifeBuoy,
  LockKeyhole,
  Store,
  Wallet,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { ConfirmSubmit } from "@/components/admin/submit-buttons";
import {
  StoreSettingsForm,
  SupportRequestForm,
} from "@/components/admin/settings-forms";
import { toggleStoreActiveAction } from "@/app/(admin)/admin/actions";
import { db } from "@/db";
import { orgs, stores, supportRequests } from "@/db/schema";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Store settings" };

export default async function AdminSettingsPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const [row] = await db
    .select({ store: stores, org: orgs })
    .from(stores)
    .innerJoin(orgs, eq(orgs.id, stores.orgId))
    .where(eq(stores.id, session.storeId))
    .limit(1);
  if (!row) {
    return (
      <div className="rounded-3xl border border-line bg-cream px-6 py-14 text-center">
        <p className="text-sm text-muted">Store settings are unavailable.</p>
      </div>
    );
  }

  const requests = await db
    .select()
    .from(supportRequests)
    .where(
      and(
        eq(supportRequests.storeId, session.storeId),
        eq(supportRequests.orgId, row.org.id),
      ),
    )
    .orderBy(desc(supportRequests.createdAt))
    .limit(5);

  return (
    <div>
      <PageHeader
        eyebrow={`Store settings · ${row.store.name}`}
        title="The store's operating truth."
        description="Address, hours, pickup capacity and the organisation behind this branch. Changes here affect the storefront and checkout immediately."
      />

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <SectionCard
          title="Storefront details"
          description="Only owners and managers can edit these."
        >
          <StoreSettingsForm store={row.store} />
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Organisation">
            <div className="space-y-3 px-5 py-4 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <Store className="h-3.5 w-3.5" /> Branch
                </span>
                <span className="text-right font-semibold">
                  {row.store.locality}, {row.store.city}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Organisation</span>
                <span className="text-right font-semibold">{row.org.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted">
                  <Wallet className="h-3.5 w-3.5" /> Plan
                </span>
                <span className="flex items-center gap-1.5">
                  <StatusPill tone="forest">{row.org.plan}</StatusPill>
                  <StatusPill
                    tone={
                      row.org.subscriptionStatus === "active"
                        ? "emerald"
                        : "amber"
                    }
                  >
                    {row.org.subscriptionStatus}
                  </StatusPill>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Seats</span>
                <span className="font-semibold">{row.org.seatsLimit} included</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Billing contact</span>
                <span className="text-right font-semibold">
                  {row.org.contactName ?? "—"}
                </span>
              </div>
              <p className="rounded-xl bg-paper/60 px-3 py-2 text-[10px] leading-relaxed text-muted">
                Plan and billing changes are managed by the Kartbuddy platform
                team. Contact support to change your subscription.
              </p>
            </div>
          </SectionCard>

          <SectionCard title="Security posture">
            <ul className="divide-y divide-line/60 text-[11px]">
              <li className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="flex items-center gap-1.5 text-muted">
                  <LockKeyhole className="h-3.5 w-3.5" /> Sessions
                </span>
                <span className="font-semibold">HttpOnly · 12h TTL</span>
              </li>
              <li className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-muted">PIN hashing</span>
                <span className="font-semibold">scrypt + pepper</span>
              </li>
              <li className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-muted">Store isolation</span>
                <span className="font-semibold">Enforced server-side</span>
              </li>
            </ul>
          </SectionCard>

          {session.role === "owner" ? (
            <SectionCard
              title="Store availability"
              description="Pausing signs everyone out and hides checkout."
            >
              <form
                action={toggleStoreActiveAction}
                className="space-y-2 px-5 py-4"
              >
                <input
                  type="hidden"
                  name="isActive"
                  value={row.store.isActive ? "off" : "on"}
                />
                {row.store.isActive ? (
                  <>
                    <p className="text-[11px] leading-relaxed text-muted">
                      This branch is live. Pausing is immediate and requires the
                      Kartbuddy platform team to reactivate it.
                    </p>
                    <ConfirmSubmit
                      message={`Pause ${row.store.name}? Staff will be signed out and shoppers cannot place orders.`}
                      pendingLabel="Pausing…"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      <CircleSlash className="h-3.5 w-3.5" /> Pause store
                    </ConfirmSubmit>
                  </>
                ) : (
                  <>
                    <p className="text-[11px] leading-relaxed text-muted">
                      This branch is paused.{" "}
                      {row.store.suspendedReason ?? "No reason recorded."}
                    </p>
                    <ConfirmSubmit
                      message={`Reactivate ${row.store.name}?`}
                      pendingLabel="Reactivating…"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                    >
                      Reactivate store
                    </ConfirmSubmit>
                  </>
                )}
              </form>
            </SectionCard>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <SectionCard
          title="Support requests"
          description="Sent to the Kartbuddy platform team."
        >
          {requests.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <LifeBuoy className="mx-auto h-6 w-6 text-leaf" />
              <p className="mt-2 text-xs font-semibold">No requests yet.</p>
              <p className="mt-1 text-[11px] text-muted">
                Raise an issue if billing, access or platform behaviour looks
                wrong.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {requests.map((request) => (
                <li key={request.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold">{request.subject}</p>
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
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted">
                    {request.body}
                  </p>
                  <p className="mt-1 text-[10px] text-muted/80">
                    {request.createdBy} · {formatDate(request.createdAt)} ·{" "}
                    {timeAgo(request.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Open a support request"
          description="Goes to the super-admin portal."
        >
          <SupportRequestForm />
        </SectionCard>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-muted">
        <span>
          Store ID <code className="rounded bg-paper px-1">{row.store.id}</code>
        </span>
        <span>·</span>
        <span>
          Org ID <code className="rounded bg-paper px-1">{row.org.id}</code>
        </span>
        <Link
          href="/staff"
          className="ml-auto inline-flex items-center gap-1 font-semibold text-forest hover:underline"
        >
          Staff workspace <ArrowUpRight className="h-3 w-3" />
        </Link>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 font-semibold text-forest hover:underline"
        >
          Storefront <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
