import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Package,
  XCircle,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/admin/submit-buttons";
import { recordAuditItemAction } from "@/app/(admin)/admin/actions";
import { getStockAudit } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAuditDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const { id } = await params;
  const data = await getStockAudit(session.storeId, id);
  if (!data) notFound();

  const { audit, items } = data;
  const accuracy =
    audit.checkedCount > 0
      ? Math.round((audit.correctCount / audit.checkedCount) * 100)
      : null;
  const pending = items.filter((row) => row.item.isCorrect === null);
  const finished = audit.status === "completed";

  return (
    <div>
      <Link
        href="/admin/audits"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Stock audits
      </Link>

      <div className="mt-3">
        <PageHeader
          eyebrow={`Stock audit · ${formatDate(audit.createdAt)}`}
          title={audit.title}
          description={`Sampled by ${audit.createdBy} · ${audit.checkedCount}/${audit.sampleSize} checked · ${
            accuracy === null ? "no verdicts yet" : `${accuracy}% accurate`
          }`}
          actions={
            <StatusPill tone={finished ? "emerald" : "amber"}>
              {finished ? "Completed" : "In progress"}
            </StatusPill>
          }
        />
      </div>

      {finished ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Audit completed{" "}
          {audit.completedAt ? timeAgo(audit.completedAt) : ""}. Accuracy{" "}
          <span className="font-semibold">{accuracy}%</span>.
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-line bg-cream px-4 py-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted">
              {pending.length} item{pending.length === 1 ? "" : "s"} left to check
            </span>
            <span className="font-semibold">{audit.correctCount} correct</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper">
            <div
              className="h-full rounded-full bg-forest"
              style={{
                width: `${
                  audit.sampleSize > 0
                    ? Math.round((audit.checkedCount / audit.sampleSize) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      <SectionCard
        className="mt-5"
        title="Shelf observations"
        description="Compare expected state with what you see. Discrepancies are logged separately and do not change stock."
      >
        <ul className="divide-y divide-line/60">
          {items.map((row) => {
            const checked = row.item.isCorrect !== null;
            const correct = row.item.isCorrect === true;
            return (
              <li key={row.item.id} className="px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper text-xl">
                    {row.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold">{row.name}</p>
                      {checked ? (
                        <StatusPill tone={correct ? "emerald" : "rose"}>
                          {correct ? "Matched" : "Discrepancy"}
                        </StatusPill>
                      ) : (
                        <StatusPill tone="amber">Unchecked</StatusPill>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {row.unitLabel} · Aisle {row.aisle}, shelf {row.shelf} ·
                      expected{" "}
                      <span className="font-semibold">
                        {row.item.expectedState}
                      </span>
                      {row.item.observedState
                        ? ` · observed ${row.item.observedState}`
                        : ""}
                    </p>
                    {checked ? (
                      <p className="mt-1 text-[10px] text-muted">
                        Checked by {row.item.checkedBy ?? "staff"}
                        {row.item.checkedAt
                          ? ` · ${timeAgo(row.item.checkedAt)}`
                          : ""}
                        {row.item.note ? ` · ${row.item.note}` : ""}
                      </p>
                    ) : null}

                    {!checked && !finished ? (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <form action={recordAuditItemAction}>
                          <input type="hidden" name="auditId" value={audit.id} />
                          <input type="hidden" name="itemId" value={row.item.id} />
                          <input type="hidden" name="verdict" value="correct" />
                          <SubmitButton
                            pendingLabel="Saving…"
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-2 text-[11px] font-semibold text-cream hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Matches
                            expected
                          </SubmitButton>
                        </form>

                        <form
                          action={recordAuditItemAction}
                          className="flex flex-wrap items-end gap-1.5"
                        >
                          <input type="hidden" name="auditId" value={audit.id} />
                          <input type="hidden" name="itemId" value={row.item.id} />
                          <input type="hidden" name="verdict" value="incorrect" />
                          <select
                            name="observedState"
                            defaultValue="low"
                            aria-label="Observed state"
                            className="rounded-lg border border-line bg-cream px-2 py-2 text-[11px] outline-none focus:border-forest/40"
                          >
                            <option value="in">Saw in stock</option>
                            <option value="low">Saw few left</option>
                            <option value="out">Saw out</option>
                          </select>
                          <input
                            name="note"
                            maxLength={200}
                            placeholder="Note"
                            className="w-32 rounded-lg border border-line bg-cream px-2 py-2 text-[11px] outline-none focus:border-forest/40"
                          />
                          <SubmitButton
                            pendingLabel="Saving…"
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Log discrepancy
                          </SubmitButton>
                        </form>
                      </div>
                    ) : null}
                  </div>
                  {checked ? (
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                        correct
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {correct ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-paper/40 px-5 py-3 text-[11px]">
          <span className="text-muted">
            Running accuracy:{" "}
            <span className="font-semibold text-ink">
              {accuracy === null ? "—" : `${accuracy}%`}
            </span>
          </span>
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1 font-semibold text-forest hover:underline"
          >
            <Package className="h-3.5 w-3.5" /> Fix stock in inventory
          </Link>
        </div>
      </SectionCard>

      {pending.length > 0 && !finished ? (
        <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted">
          <ClipboardCheck className="h-3.5 w-3.5" /> The audit completes
          automatically when every sampled SKU has a verdict.
        </p>
      ) : null}
    </div>
  );
}
