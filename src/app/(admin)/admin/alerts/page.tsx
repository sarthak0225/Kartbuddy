import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Info,
  ShieldAlert,
} from "lucide-react";
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { getStoreAlerts } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alerts" };

const tabs = ["all", "critical", "warning", "info"] as const;

export default async function AdminAlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ severity?: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const params = await searchParams;
  const severity = tabs.includes(
    (params.severity ?? "") as (typeof tabs)[number],
  )
    ? params.severity!
    : "all";
  const alerts = await getStoreAlerts(session.storeId);
  const counts = {
    critical: alerts.filter((alert) => alert.severity === "critical").length,
    warning: alerts.filter((alert) => alert.severity === "warning").length,
    info: alerts.filter((alert) => alert.severity === "info").length,
  };
  const filtered =
    severity === "all"
      ? alerts
      : alerts.filter((alert) => alert.severity === severity);

  return (
    <div>
      <PageHeader
        eyebrow="Operational alerts"
        title="What needs you now."
        description="Alerts are computed from live stock states, freshness windows and the counter queue — not manually created. Fix the cause and the alert clears."
        actions={
          <>
            <Link
              href="/admin/inventory"
              className="rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              Inventory
            </Link>
            <Link
              href="/admin/verification"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              Verification <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-3 gap-3">
        {[
          {
            label: "Critical",
            value: counts.critical,
            icon: ShieldAlert,
            cls: "bg-rose-50 text-rose-700",
          },
          {
            label: "Warning",
            value: counts.warning,
            icon: AlertTriangle,
            cls: "bg-amber-50 text-amber-700",
          },
          {
            label: "Info",
            value: counts.info,
            icon: Info,
            cls: "bg-sky-50 text-sky-700",
          },
        ].map((row) => (
          <div
            key={row.label}
            className="rounded-2xl border border-line bg-cream p-4"
          >
            <span
              className={`grid h-8 w-8 place-items-center rounded-lg ${row.cls}`}
            >
              <row.icon className="h-4 w-4" />
            </span>
            <p className="mt-2 font-display text-2xl font-semibold">{row.value}</p>
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
              {row.label}
            </p>
          </div>
        ))}
      </div>

      <SectionCard
        className="mt-5"
        title="Alert queue"
        description={`${filtered.length} alert${filtered.length === 1 ? "" : "s"} matching`}
      >
        <div className="flex flex-wrap gap-1.5 border-b border-line/70 px-4 py-3">
          {tabs.map((tab) => (
            <Link
              key={tab}
              href={
                tab === "all" ? "/admin/alerts" : `/admin/alerts?severity=${tab}`
              }
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                severity === tab
                  ? "bg-forest text-cream"
                  : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
              }`}
            >
              {tab}
              {tab !== "all" ? ` · ${counts[tab]}` : ` · ${alerts.length}`}
            </Link>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="All clear."
              body="No alerts in this bucket. Stock, freshness and the counter queue are within their thresholds."
              icon={<CheckCircle2 className="h-6 w-6" />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {filtered.map((alert) => (
              <li key={alert.id}>
                <Link
                  href={alert.href}
                  className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-paper/40"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      alert.severity === "critical"
                        ? "bg-rose-50 text-rose-600"
                        : alert.severity === "warning"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-sky-50 text-sky-700"
                    }`}
                  >
                    {alert.severity === "critical" ? (
                      <ShieldAlert className="h-5 w-5" />
                    ) : alert.severity === "warning" ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <BellRing className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">{alert.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                      {alert.detail}
                    </p>
                  </div>
                  <StatusPill
                    tone={
                      alert.severity === "critical"
                        ? "rose"
                        : alert.severity === "warning"
                          ? "amber"
                          : "sky"
                    }
                  >
                    {alert.severity}
                  </StatusPill>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <p className="mt-3 text-[10px] leading-relaxed text-muted">
        Alerts do not send outbound messages in the pilot. They are derived each
        time this page loads, so acting on the linked page updates the queue
        immediately.
      </p>
    </div>
  );
}
