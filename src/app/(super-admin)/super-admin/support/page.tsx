import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Inbox,
  LifeBuoy,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/admin/submit-buttons";
import { updateSupportStatusAction } from "@/app/(super-admin)/super-admin/actions";
import { getPlatformSupport } from "@/db/super-admin-queries";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Support" };

const tabs = ["open", "in_progress", "resolved", "all"] as const;

export default async function SuperAdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = tabs.includes((params.status ?? "") as (typeof tabs)[number])
    ? (params.status as (typeof tabs)[number])
    : "open";
  const all = await getPlatformSupport();
  const filtered =
    status === "all"
      ? all
      : all.filter((row) => row.request.status === status);
  const counts = {
    open: all.filter((row) => row.request.status === "open").length,
    in_progress: all.filter((row) => row.request.status === "in_progress").length,
    resolved: all.filter((row) => row.request.status === "resolved").length,
  };
  const high = all.filter(
    (row) =>
      row.request.priority === "high" && row.request.status !== "resolved",
  ).length;

  return (
    <div>
      <PageHeader
        eyebrow="Tenant support"
        title="The platform inbox."
        description="Requests raised by store owners and managers. Status changes are audited and reflected back in the tenant's store settings."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Open"
          value={String(counts.open)}
          hint="Awaiting triage"
          icon={<Inbox className="h-4 w-4" />}
          tone={counts.open > 0 ? "amber" : "emerald"}
        />
        <AdminStat
          label="In progress"
          value={String(counts.in_progress)}
          hint="Being worked"
          icon={<Clock3 className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Resolved"
          value={String(counts.resolved)}
          hint="Lifetime"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="High priority"
          value={String(high)}
          hint="Unresolved"
          icon={<LifeBuoy className="h-4 w-4" />}
          tone={high > 0 ? "rose" : "stone"}
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Requests"
        description={`${filtered.length} request${filtered.length === 1 ? "" : "s"} in this view`}
      >
        <div className="flex flex-wrap gap-1.5 border-b border-line/70 px-4 py-3">
          {tabs.map((tab) => (
            <Link
              key={tab}
              href={
                tab === "open"
                  ? "/super-admin/support"
                  : `/super-admin/support?status=${tab}`
              }
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                status === tab
                  ? "bg-forest text-cream"
                  : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
              }`}
            >
              {tab.replaceAll("_", " ")}
              {tab !== "all"
                ? ` · ${counts[tab as keyof typeof counts]}`
                : ` · ${all.length}`}
            </Link>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Nothing in this bucket."
              body="Support requests raised from store settings appear here in real time."
              icon={<LifeBuoy className="h-6 w-6" />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {filtered.map((row) => {
              const request = row.request;
              return (
                <li key={request.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                        request.priority === "high"
                          ? "bg-rose-50 text-rose-600"
                          : request.priority === "low"
                            ? "bg-stone-100 text-stone-500"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      <LifeBuoy className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold">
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
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">
                        {request.body}
                      </p>
                      <p className="mt-1 text-[10px] text-muted">
                        <Link
                          href={`/super-admin/organizations/${request.orgId}`}
                          className="font-semibold text-forest hover:underline"
                        >
                          {row.orgName}
                        </Link>
                        {row.storeName ? ` · ${row.storeName}` : ""} ·{" "}
                        {request.createdBy} · {timeAgo(request.createdAt)}
                        {request.updatedAt
                          ? ` · updated ${timeAgo(request.updatedAt)}`
                          : ""}
                      </p>
                    </div>
                    <Link
                      href={`/super-admin/organizations/${request.orgId}`}
                      className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1.5 text-[10px] font-semibold text-forest hover:border-forest/30"
                    >
                      Tenant <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>

                  <form
                    action={updateSupportStatusAction}
                    className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-paper/50 px-2.5 py-2"
                  >
                    <input
                      type="hidden"
                      name="requestId"
                      value={request.id}
                    />
                    <select
                      name="status"
                      defaultValue={request.status}
                      aria-label={`Status for ${request.subject}`}
                      className="rounded-lg border border-line bg-cream px-2 py-1.5 text-[10px] outline-none focus:border-forest/40"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <SubmitButton
                      pendingLabel="Saving…"
                      className="rounded-full bg-forest px-2.5 py-1.5 text-[10px] font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                    >
                      Update status
                    </SubmitButton>
                    <span className="text-[10px] text-muted">
                      Tenant sees the new state on refresh.
                    </span>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
