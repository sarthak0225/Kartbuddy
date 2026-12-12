import Link from "next/link";
import { sql } from "drizzle-orm";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  KeyRound,
  Server,
  ShieldCheck,
  Store,
} from "lucide-react";
import {
  AdminStat,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { db } from "@/db";
import { getPlatformHealth } from "@/db/super-admin-queries";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Platform health" };

export default async function SuperAdminHealthPage() {
  const started = Date.now();
  let dbOk = true;
  let dbLatency = 0;
  try {
    await db.execute(sql`select 1`);
    dbLatency = Date.now() - started;
  } catch {
    dbOk = false;
  }

  const health = await getPlatformHealth();

  return (
    <div>
      <PageHeader
        eyebrow="Platform health"
        title="Keep the rails visible."
        description="Database row counts, session hygiene, recent access anomalies and the last order through the network. Read-only observability — no destructive controls on this page."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Database"
          value={dbOk ? "Responding" : "Unavailable"}
          hint={dbOk ? `${dbLatency} ms probe` : "Check the server logs"}
          icon={<Database className="h-4 w-4" />}
          tone={dbOk ? "emerald" : "rose"}
        />
        <AdminStat
          label="Active sessions"
          value={String(health.activeSessions)}
          hint={`${health.expiredSessions} expired rows`}
          icon={<KeyRound className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Failed logins 24h"
          value={String(health.failedLogins24h)}
          hint={health.failedLogins24h > 0 ? "Review if unexpected" : "No anomalies"}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone={health.failedLogins24h > 3 ? "rose" : "forest"}
        />
        <AdminStat
          label="Last order"
          value={health.lastOrder ? health.lastOrder.publicId : "—"}
          hint={
            health.lastOrder
              ? `${health.lastOrder.storeName} · ${timeAgo(health.lastOrder.createdAt)}`
              : "No orders yet"
          }
          icon={<Activity className="h-4 w-4" />}
          tone="stone"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <SectionCard
          title="Data volume"
          description="Live row counts across the shared database."
        >
          <div className="grid grid-cols-2 gap-2 px-5 py-4 sm:grid-cols-4">
            {[
              { label: "Organizations", value: health.orgs },
              { label: "Branches", value: health.stores },
              { label: "Accounts", value: health.accounts },
              { label: "Staff", value: health.staff },
              { label: "Store SKUs", value: health.storeProducts },
              { label: "Orders", value: health.orders },
              { label: "Order items", value: health.orderItems },
              { label: "Auth events", value: health.authEvents },
            ].map((row) => (
              <div
                key={row.label}
                className="rounded-2xl border border-line/70 bg-paper/40 px-3 py-2.5"
              >
                <p className="font-display text-xl font-semibold">{row.value}</p>
                <p className="text-[9px] uppercase tracking-wide text-muted">
                  {row.label}
                </p>
              </div>
            ))}
          </div>
          <div className="border-t border-line/70 px-5 py-3 text-[10px] leading-relaxed text-muted">
            Supabase Postgres with managed backups. Row counts are read live on
            each request; no analytics warehouse is connected in the pilot.
          </div>
        </SectionCard>

        <SectionCard
          title="Access activity · 24h"
          description="Authentication events by type."
        >
          {health.authToday.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-muted">
              No authentication events in the last 24 hours.
            </p>
          ) : (
            <ul className="divide-y divide-line/60">
              {health.authToday.map((row) => (
                <li
                  key={row.event}
                  className="flex items-center justify-between gap-2 px-5 py-2.5 text-[11px]"
                >
                  <span className="capitalize text-muted">
                    {row.event.replaceAll("_", " ")}
                  </span>
                  <span className="font-semibold">{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        className="mt-5"
        title="Service checks"
        description="What is wired, and what is deliberately limited."
      >
        <ul className="divide-y divide-line/60 text-[11px]">
          {[
            {
              ok: dbOk,
              title: "Database",
              detail: dbOk
                ? `Postgres responds in ${dbLatency} ms over the pooled connection.`
                : "Database probe failed. Check DATABASE_URL and the Supabase project status.",
            },
            {
              ok: true,
              title: "Session store",
              detail: `${health.activeSessions} active · ${health.expiredSessions} expired. Expired sessions are rejected on lookup.`,
            },
            {
              ok: true,
              title: "Store isolation",
              detail:
                "Admin and staff guards require a store-scoped session. Super admin is the only role without a store.",
            },
            {
              ok: true,
              title: "Payment separation",
              detail:
                "Payment confirmation and pickup handover are distinct server actions; pickup requires paid status and blocks duplicates.",
            },
            {
              ok: false,
              title: "Outbound email / SMS",
              detail:
                "Not integrated in the pilot. Login is PIN-based, pickup barcode is browser-displayed, and support is in-app.",
            },
            {
              ok: false,
              title: "Payment gateway",
              detail:
                "No online payment is collected. Counters record cash, UPI or card manually with staff attribution.",
            },
          ].map((check) => (
            <li key={check.title} className="flex items-start gap-3 px-5 py-3">
              <span
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  check.ok
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {check.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{check.title}</p>
                  <StatusPill tone={check.ok ? "emerald" : "amber"}>
                    {check.ok ? "Healthy" : "Pilot limit"}
                  </StatusPill>
                </div>
                <p className="mt-0.5 leading-relaxed text-muted">
                  {check.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { href: "/super-admin/audit", label: "System audit", icon: ShieldCheck },
          { href: "/super-admin/stores", label: "Branches", icon: Store },
          { href: "/super-admin/support", label: "Support", icon: Clock3 },
          { href: "/super-admin/usage", label: "Usage", icon: Server },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-3.5 py-3 text-xs font-semibold text-forest hover:border-forest/30"
          >
            <link.icon className="h-4 w-4 text-leaf" /> {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
