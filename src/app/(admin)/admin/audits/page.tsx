import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Plus,
  ShieldCheck,
  Target,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/admin/submit-buttons";
import { createStockAuditAction } from "@/app/(admin)/admin/actions";
import { getStockAudits } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Stock audits" };

export default async function AdminAuditsPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const audits = await getStockAudits(session.storeId);
  const completed = audits.filter((audit) => audit.status === "completed");
  const open = audits.filter((audit) => audit.status !== "completed");
  const averageAccuracy =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, audit) => sum + (audit.accuracy ?? 0), 0) /
            completed.length,
        )
      : null;

  return (
    <div>
      <PageHeader
        eyebrow="Stock accuracy"
        title="Trust is measurable."
        description="Spot-check a random sample of SKUs against the shelf. Accuracy scores roll up here, while discrepancies point to the exact product to fix."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Average accuracy"
          value={averageAccuracy === null ? "—" : `${averageAccuracy}%`}
          hint={`${completed.length} completed audits`}
          icon={<Target className="h-4 w-4" />}
          tone={
            averageAccuracy !== null && averageAccuracy >= 90
              ? "emerald"
              : "amber"
          }
        />
        <AdminStat
          label="Open audits"
          value={String(open.length)}
          hint="Finish before the shift ends"
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="SKUs checked"
          value={String(
            completed.reduce((sum, audit) => sum + audit.checkedCount, 0),
          )}
          hint="Across all audits"
          icon={<ClipboardCheck className="h-4 w-4" />}
          tone="forest"
        />
        <AdminStat
          label="Discrepancies found"
          value={String(
            completed.reduce(
              (sum, audit) => sum + (audit.checkedCount - audit.correctCount),
              0,
            ),
          )}
          hint="Fixed from inventory"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="rose"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <SectionCard
          title="Audit history"
          description="Newest first. Open an audit to record shelf observations."
        >
          {audits.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No audits yet."
                body="Start with a 10-SKU sample. It takes a few minutes and gives you a defensible accuracy number."
                icon={<ClipboardCheck className="h-6 w-6" />}
              />
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {audits.map((audit) => {
                const accuracy = audit.accuracy;
                return (
                  <li key={audit.id}>
                    <Link
                      href={`/admin/audits/${audit.id}`}
                      className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-paper/40"
                    >
                      <span
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                          audit.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {audit.status === "completed" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <ClipboardCheck className="h-5 w-5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-xs font-semibold">
                            {audit.title}
                          </p>
                          <StatusPill
                            tone={
                              audit.status === "completed" ? "emerald" : "amber"
                            }
                          >
                            {audit.status}
                          </StatusPill>
                        </div>
                        <p className="mt-0.5 text-[10px] text-muted">
                          {audit.createdBy} · {formatDate(audit.createdAt)} ·{" "}
                          {audit.checkedCount}/{audit.sampleSize} checked
                        </p>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
                          <div
                            className={`h-full rounded-full ${
                              accuracy !== null && accuracy >= 90
                                ? "bg-emerald-500"
                                : "bg-amber-400"
                            }`}
                            style={{
                              width: `${
                                audit.sampleSize > 0
                                  ? Math.round(
                                      (audit.checkedCount / audit.sampleSize) *
                                        100,
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-display text-xl font-semibold">
                          {accuracy === null ? "—" : `${accuracy}%`}
                        </p>
                        <p className="text-[9px] uppercase tracking-wide text-muted">
                          accuracy
                        </p>
                      </div>
                      <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Start an audit"
          description="Random sample across active SKUs."
        >
          <form action={createStockAuditAction} className="space-y-3 px-5 py-4">
            <div>
              <label
                htmlFor="title"
                className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted"
              >
                Title
              </label>
              <input
                id="title"
                name="title"
                maxLength={90}
                placeholder="Weekly trust audit"
                className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
              />
            </div>
            <div>
              <label
                htmlFor="sampleSize"
                className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted"
              >
                Sample size
              </label>
              <select
                id="sampleSize"
                name="sampleSize"
                defaultValue="10"
                className="w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none focus:border-forest/40"
              >
                {[5, 10, 15, 20, 30, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} SKUs
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton
              pendingLabel="Creating…"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream hover:bg-leaf disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> Create audit
            </SubmitButton>
            <p className="text-[10px] leading-relaxed text-muted">
              The sample is chosen at random from in-catalogue SKUs. Discrepancies
              are logged but never auto-correct stock — fix those deliberately in
              Inventory.
            </p>
          </form>
        </SectionCard>
      </div>

      {completed.length > 0 ? (
        <p className="mt-4 text-[10px] text-muted">
          Last completed audit{" "}
          {timeAgo(completed[0].completedAt ?? completed[0].createdAt)} ·{" "}
          {completed[0].title}
        </p>
      ) : null}
    </div>
  );
}
