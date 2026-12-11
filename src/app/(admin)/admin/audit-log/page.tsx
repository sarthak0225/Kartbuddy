import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  FileClock,
  KeyRound,
  Package,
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
import { getAuditLog } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { formatDate, formatTime, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Audit log" };

const kinds = [
  { value: "all", label: "Everything" },
  { value: "inventory", label: "Inventory" },
  { value: "verification", label: "Verification" },
  { value: "order", label: "Orders" },
  { value: "auth", label: "Access" },
] as const;

const kindMeta = {
  inventory: { icon: Package, tone: "amber" as const, label: "Inventory" },
  verification: {
    icon: ClipboardCheck,
    tone: "sky" as const,
    label: "Verification",
  },
  order: { icon: ShoppingBag, tone: "forest" as const, label: "Order" },
  auth: { icon: KeyRound, tone: "stone" as const, label: "Access" },
  audit: { icon: ShieldCheck, tone: "emerald" as const, label: "Audit" },
};

export default async function AdminAuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; q?: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const params = await searchParams;
  const kind = kinds.some((row) => row.value === params.kind)
    ? params.kind!
    : "all";
  const entries = await getAuditLog(session.storeId, {
    kind,
    q: params.q,
    limit: 150,
  });

  const groups = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = formatDate(entry.at);
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Audit log"
        title="A complete chain of custody."
        description="Stock edits, shelf walks, order transitions and sign-ins in one immutable timeline. Filter by kind or search the actor, item or note."
      />

      <SectionCard
        className="mt-5"
        title="Activity"
        description={`${entries.length} events shown · newest first`}
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Search actor, product, order or note"
              className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
            />
          </label>
          <input type="hidden" name="kind" value={kind} />
          <button
            type="submit"
            className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
          >
            Search
          </button>
          {params.q ? (
            <Link
              href={`/admin/audit-log?kind=${kind}`}
              className="text-[11px] font-semibold text-muted hover:text-forest"
            >
              Clear
            </Link>
          ) : null}
        </form>

        <div className="flex flex-wrap gap-1.5 border-b border-line/70 px-4 py-2.5">
          {kinds.map((row) => (
            <Link
              key={row.value}
              href={
                row.value === "all"
                  ? "/admin/audit-log"
                  : `/admin/audit-log?kind=${row.value}`
              }
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                kind === row.value
                  ? "bg-forest text-cream"
                  : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
              }`}
            >
              {row.label}
            </Link>
          ))}
        </div>

        {entries.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No activity matches."
              body="Try a different kind or clear the search. Activity appears here as staff work the store."
              icon={<FileClock className="h-6 w-6" />}
            />
          </div>
        ) : (
          <div>
            {[...groups.entries()].map(([day, dayEntries]) => (
              <div key={day}>
                <p className="border-y border-line/60 bg-paper/40 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  {day}
                </p>
                <ul className="divide-y divide-line/50">
                  {dayEntries.map((entry) => {
                    const meta = kindMeta[entry.kind];
                    const Icon = meta.icon;
                    const body = (
                      <>
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-forest">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[11px] font-semibold">
                              {entry.title}
                            </p>
                            <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                          </div>
                          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                            {entry.detail}
                          </p>
                          <p className="mt-0.5 text-[10px] text-muted/80">
                            {entry.actor} · {formatTime(entry.at)} ·{" "}
                            {timeAgo(entry.at)}
                          </p>
                        </div>
                        {entry.href ? (
                          <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted" />
                        ) : null}
                      </>
                    );
                    return (
                      <li key={entry.id}>
                        {entry.href ? (
                          <Link
                            href={entry.href}
                            className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-paper/40"
                          >
                            {body}
                          </Link>
                        ) : (
                          <div className="flex items-start gap-3 px-5 py-3">
                            {body}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <p className="mt-3 text-[10px] leading-relaxed text-muted">
        Access events are recorded at sign-in and sign-out. Inventory and order
        events carry the signed-in staff member&apos;s name. The log is
        append-only from the console; no delete action exists.
      </p>
    </div>
  );
}
