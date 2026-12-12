import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Download,
  Filter,
  History,
  Package,
  Search,
  Upload,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { Pagination } from "@/components/admin/pagination";
import { SubmitButton } from "@/components/admin/submit-buttons";
import {
  getAdminCatalog,
  getInventoryEvents,
} from "@/db/admin-queries";
import { getStoreHealth } from "@/db/queries";
import { quickUpdateStockAction } from "@/app/(admin)/admin/actions";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory" };

const stateTone = { in: "emerald", low: "amber", out: "rose" } as const;

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    state?: string;
    page?: string;
  }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const params = await searchParams;
  const [data, health, events] = await Promise.all([
    getAdminCatalog(session.storeId, {
      q: params.q,
      state: params.state,
      page: Number(params.page ?? 1) || 1,
      perPage: 15,
    }),
    getStoreHealth(session.storeId),
    getInventoryEvents(session.storeId, 14),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Inventory"
        title="The shelf, accounted for."
        description="Adjust stock with an audited reason-free quick edit, or use the CSV importer for a full count. Every change writes an inventory event with your name."
        actions={
          <>
            <Link
              href="/api/admin/export?type=catalog"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              <Download className="h-4 w-4" /> Export
            </Link>
            <Link
              href="/admin/data"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              <Upload className="h-4 w-4" /> Import CSV
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="In stock"
          value={String(health.inCount)}
          hint={`${health.total} active SKUs`}
          icon={<Boxes className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Few left"
          value={String(health.lowCount)}
          hint="Shoppers see the low flag"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="Out of stock"
          value={String(health.outCount)}
          hint="Blocked at checkout"
          icon={<Package className="h-4 w-4" />}
          tone="rose"
        />
        <AdminStat
          label="Past freshness window"
          value={String(health.staleCount)}
          hint="Needs a shelf walk"
          icon={<History className="h-4 w-4" />}
          tone="stone"
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Stock levels"
        description="Quick saves are compare-and-set: if another teammate edits the same SKU, your save is rejected silently rather than overwriting them."
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
          <label className="relative min-w-[190px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={data.q}
              placeholder="Search the shelf"
              className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
            />
          </label>
          <label className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <select
              name="state"
              defaultValue={data.state}
              className="rounded-xl border border-line bg-cream py-2 pl-8 pr-7 text-xs outline-none focus:border-forest/40"
            >
              <option value="">Any state</option>
              <option value="in">In stock</option>
              <option value="low">Few left</option>
              <option value="out">Out</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
          >
            Apply
          </button>
          {data.q || data.state ? (
            <Link
              href="/admin/inventory"
              className="text-[11px] font-semibold text-muted hover:text-forest"
            >
              Clear
            </Link>
          ) : null}
        </form>

        {data.items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No stock rows match."
              body="Try a different search, or add products from the catalogue first."
              action={{ href: "/admin/inventory", label: "Reset filters" }}
              icon={<Boxes className="h-6 w-6" />}
            />
          </div>
        ) : (
          <>
          <ul className="divide-y divide-line/60 md:hidden">
            {data.items.map((item) => (
              <li key={item.storeProductId} className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-paper text-xl">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-muted">
                      Aisle {item.aisle}/{item.shelf} · {item.unitLabel} ·{" "}
                      {item.lastVerifiedAt
                        ? timeAgo(item.lastVerifiedAt)
                        : "Never verified"}
                    </p>
                  </div>
                  <StatusPill tone={stateTone[item.stockState]}>
                    {item.stockState === "low" ? "Few left" : item.stockState}
                  </StatusPill>
                </div>
                <form
                  action={quickUpdateStockAction}
                  className="mt-2.5 grid grid-cols-[1fr_4.5rem_auto] items-center gap-2"
                >
                  <input
                    type="hidden"
                    name="storeProductId"
                    value={item.storeProductId}
                  />
                  <select
                    name="stockState"
                    defaultValue={item.stockState}
                    aria-label={`Stock state for ${item.name}`}
                    className="min-h-11 rounded-xl border border-line bg-cream px-2.5 text-xs outline-none focus:border-forest/40"
                  >
                    <option value="in">In stock</option>
                    <option value="low">Low</option>
                    <option value="out">Out</option>
                  </select>
                  <input
                    name="qty"
                    type="number"
                    min="0"
                    max="9999"
                    defaultValue={item.qtyEstimate}
                    aria-label={`Estimated quantity for ${item.name}`}
                    className="min-h-11 w-full rounded-xl border border-line bg-cream px-2.5 text-xs outline-none focus:border-forest/40"
                  />
                  <SubmitButton
                    pendingLabel="…"
                    className="min-h-11 rounded-xl bg-forest px-4 text-[11px] font-semibold text-cream hover:bg-leaf disabled:opacity-60"
                  >
                    Save
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Product</th>
                  <th className="px-3 py-2.5 font-semibold">Aisle</th>
                  <th className="px-3 py-2.5 font-semibold">Last check</th>
                  <th className="px-3 py-2.5 font-semibold">Quick adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.items.map((item) => (
                  <tr key={item.storeProductId} className="hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                          {item.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{item.name}</p>
                          <p className="mt-0.5 text-[10px] text-muted">
                            <StatusPill tone={stateTone[item.stockState]}>
                              {item.stockState === "low"
                                ? "Few left"
                                : item.stockState}
                            </StatusPill>{" "}
                            · {item.qtyEstimate} est. · {item.unitLabel}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {item.aisle} / {item.shelf}
                    </td>
                    <td className="px-3 py-3 text-[10px] text-muted">
                      {item.lastVerifiedAt
                        ? `${timeAgo(item.lastVerifiedAt)} · ${item.lastVerifiedBy ?? "staff"}`
                        : "Never verified"}
                    </td>
                    <td className="px-3 py-3">
                      <form
                        action={quickUpdateStockAction}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="hidden"
                          name="storeProductId"
                          value={item.storeProductId}
                        />
                        <select
                          name="stockState"
                          defaultValue={item.stockState}
                          className="rounded-lg border border-line bg-cream px-2 py-1.5 text-[11px] outline-none focus:border-forest/40"
                        >
                          <option value="in">In</option>
                          <option value="low">Low</option>
                          <option value="out">Out</option>
                        </select>
                        <input
                          name="qty"
                          type="number"
                          min="0"
                          max="9999"
                          defaultValue={item.qtyEstimate}
                          aria-label={`Estimated quantity for ${item.name}`}
                          className="w-16 rounded-lg border border-line bg-cream px-2 py-1.5 text-[11px] outline-none focus:border-forest/40"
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
          </>
        )}

        <Pagination
          basePath="/admin/inventory"
          page={data.page}
          pages={data.pages}
          params={{ q: data.q || undefined, state: data.state || undefined }}
        />
      </SectionCard>

      <SectionCard
        className="mt-5"
        title="Recent inventory events"
        description="Newest first. Includes admin edits, CSV imports and staff walks."
        action={
          <Link
            href="/admin/audit-log?kind=inventory"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
          >
            Full audit log <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {events.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-muted">
            No stock changes yet.
          </p>
        ) : (
          <ul className="divide-y divide-line/60">
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                  {event.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{event.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-muted">
                    {event.oldState ?? "—"} → {event.newState} · qty{" "}
                    {event.oldQty ?? "?"} → {event.newQty ?? "?"} ·{" "}
                    {event.actor}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[10px] font-medium text-muted">
                    {event.source}
                  </p>
                  <p className="text-[10px] text-muted/70">
                    {timeAgo(event.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
