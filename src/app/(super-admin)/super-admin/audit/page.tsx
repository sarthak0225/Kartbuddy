import Link from "next/link";
import {
  FileClock,
  LifeBuoy,
  Search,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import {
  getPlatformAudit,
  type PlatformAuditEntry,
} from "@/db/super-admin-queries";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "System audit" };

const kinds = ["all", "auth", "order", "support"] as const;

const kindTone: Record<
  PlatformAuditEntry["kind"],
  "forest" | "sky" | "amber"
> = {
  auth: "forest",
  order: "sky",
  support: "amber",
};

const kindIcon = {
  auth: ShieldCheck,
  order: ShoppingBag,
  support: LifeBuoy,
};

export default async function SuperAdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; q?: string }>;
}) {
  const params = await searchParams;
  const kind = kinds.includes((params.kind ?? "") as (typeof kinds)[number])
    ? (params.kind as (typeof kinds)[number])
    : "all";
  const query = (params.q ?? "").trim().toLowerCase();
  const all = await getPlatformAudit(200);
  const filtered = all.filter((entry) => {
    if (kind !== "all" && entry.kind !== kind) return false;
    if (!query) return true;
    return `${entry.title} ${entry.detail} ${entry.actor} ${entry.orgName ?? ""} ${entry.storeName ?? ""}`
      .toLowerCase()
      .includes(query);
  });

  const counts = {
    auth: all.filter((entry) => entry.kind === "auth").length,
    order: all.filter((entry) => entry.kind === "order").length,
    support: all.filter((entry) => entry.kind === "support").length,
  };

  return (
    <div>
      <PageHeader
        eyebrow="System audit"
        title="The platform's memory."
        description="Access events, order status changes and tenant support activity in one immutable feed. Read-only — the audit trail reflects what the server recorded."
        actions={
          <Link
            href="/super-admin/health"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
          >
            <FileClock className="h-4 w-4" /> Platform health
          </Link>
        }
      />

      <SectionCard
        className="mt-5"
        title="Audit trail"
        description={`${filtered.length} of ${all.length} recent events shown · newest first`}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {kinds.map((tab) => {
              const href =
                tab === "all"
                  ? `/super-admin/audit${query ? `?q=${encodeURIComponent(query)}` : ""}`
                  : `/super-admin/audit?kind=${tab}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
              const count =
                tab === "all" ? all.length : counts[tab as keyof typeof counts];
              return (
                <Link
                  key={tab}
                  href={href}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                    kind === tab
                      ? "bg-forest text-cream"
                      : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
                  }`}
                >
                  {tab} · {count}
                </Link>
              );
            })}
          </div>
          <form
            action="/super-admin/audit"
            className="ml-auto flex min-w-0 items-center gap-1.5"
          >
            {kind !== "all" ? (
              <input type="hidden" name="kind" value={kind} />
            ) : null}
            <label className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-cream px-3 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
              <input
                type="search"
                name="q"
                defaultValue={params.q ?? ""}
                placeholder="Actor, order, tenant…"
                className="w-40 bg-transparent text-[11px] outline-none placeholder:text-muted/60 sm:w-52"
              />
            </label>
            <button
              type="submit"
              className="rounded-full bg-forest px-3 py-1.5 text-[11px] font-semibold text-cream hover:bg-leaf"
            >
              Search
            </button>
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No matching events."
              body="Try a different event type or clear the search. New activity is recorded as staff work through orders and check-ins."
              icon={<FileClock className="h-6 w-6" />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {filtered.map((entry) => {
              const Icon = kindIcon[entry.kind];
              return (
                <li key={entry.id} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-forest">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] font-semibold">{entry.title}</p>
                      <StatusPill tone={kindTone[entry.kind]}>
                        {entry.kind}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                      {entry.detail}
                    </p>
                    <p className="mt-1 text-[10px] text-muted/80">
                      {entry.actor}
                      {entry.orgName ? ` · ${entry.orgName}` : " · Platform"}
                      {entry.storeName ? ` · ${entry.storeName}` : ""} ·{" "}
                      {timeAgo(entry.at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-line/70 px-5 py-3 text-[10px] leading-relaxed text-muted">
          The feed merges authentication events, order timeline entries and
          support requests. Store-level audit pages offer deeper per-tenant
          history; this view is capped to the latest 200 events per source.
        </div>
      </SectionCard>
    </div>
  );
}
