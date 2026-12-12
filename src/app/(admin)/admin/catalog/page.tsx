import Link from "next/link";
import {
  ArrowRight,
  Download,
  Filter,
  Package,
  Plus,
  Search,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { Pagination } from "@/components/admin/pagination";
import { getAdminCatalog } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catalogue" };

const stateTone = {
  in: "emerald",
  low: "amber",
  out: "rose",
} as const;

const stateLabel = {
  in: "In stock",
  low: "Few left",
  out: "Out",
} as const;

export default async function AdminCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    state?: string;
    category?: string;
    page?: string;
    archived?: string;
  }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const params = await searchParams;
  const data = await getAdminCatalog(session.storeId, {
    q: params.q,
    state: params.state,
    category: params.category,
    page: Number(params.page ?? 1) || 1,
    perPage: 12,
  });

  const inStock = data.items.filter((item) => item.stockState === "in").length;
  const low = data.items.filter((item) => item.stockState === "low").length;
  const out = data.items.filter((item) => item.stockState === "out").length;

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Every SKU, one source of truth."
        description="Search the shelf, correct prices, attach barcodes, and move stock states. Every change is verified against your account and logged."
        actions={
          <>
            <Link
              href="/api/admin/export?type=catalog"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              <Download className="h-4 w-4" /> CSV
            </Link>
            <Link
              href="/admin/catalog/new"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
            >
              <Plus className="h-4 w-4" /> Add product
            </Link>
          </>
        }
      />

      {params.archived ? (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          Product archived. It is hidden from the storefront and stock walk, but
          its order history is preserved.
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Products"
          value={String(data.total)}
          hint="Active catalogue"
          icon={<Package className="h-4 w-4" />}
        />
        <AdminStat
          label="In stock"
          value={String(inStock)}
          hint="On this page"
          icon={<Package className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Few left"
          value={String(low)}
          hint="On this page"
          icon={<Package className="h-4 w-4" />}
          tone="amber"
        />
        <AdminStat
          label="Out"
          value={String(out)}
          hint="On this page"
          icon={<Package className="h-4 w-4" />}
          tone="rose"
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Catalogue"
        description="Prices in ₹. Barcodes power the universal scanner."
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-line/70 bg-paper/30 px-4 py-3">
          <label className="relative min-w-[190px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={data.q}
              placeholder="Search name, barcode or aisle"
              className="w-full rounded-xl border border-line bg-cream py-2 pl-9 pr-3 text-xs outline-none focus:border-forest/40"
            />
          </label>
          <label className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <select
              name="category"
              defaultValue={data.category}
              className="rounded-xl border border-line bg-cream py-2 pl-8 pr-7 text-xs outline-none focus:border-forest/40"
            >
              <option value="">All aisles</option>
              {data.categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <select
            name="state"
            defaultValue={data.state}
            className="rounded-xl border border-line bg-cream px-3 py-2 text-xs outline-none focus:border-forest/40"
          >
            <option value="">Any stock</option>
            <option value="in">In stock</option>
            <option value="low">Few left</option>
            <option value="out">Out</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream hover:bg-leaf"
          >
            Apply
          </button>
          {data.q || data.state || data.category ? (
            <Link
              href="/admin/catalog"
              className="text-[11px] font-semibold text-muted hover:text-forest"
            >
              Clear
            </Link>
          ) : null}
        </form>

        {data.items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No products match."
              body="Try another search or add a new SKU. Archived products never appear here."
              action={{ href: "/admin/catalog", label: "Reset filters" }}
              icon={<Package className="h-6 w-6" />}
            />
          </div>
        ) : (
          <>
          <ul className="divide-y divide-line/60 md:hidden">
            {data.items.map((item) => (
              <li key={item.storeProductId}>
                <Link
                  href={`/admin/catalog/${item.storeProductId}`}
                  className="flex items-center gap-3 px-4 py-3.5 active:bg-paper/60"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-paper text-xl">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {item.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-muted">
                      {item.unitLabel} · Aisle {item.aisle}/{item.shelf}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold">
                        {formatINR(item.pricePaise)}
                      </span>
                      <StatusPill tone={stateTone[item.stockState]}>
                        {stateLabel[item.stockState]}
                      </StatusPill>
                      <span className="text-[10px] text-muted">
                        {item.qtyEstimate} est.
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-line/70 bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Product</th>
                  <th className="px-3 py-2.5 font-semibold">Barcode</th>
                  <th className="px-3 py-2.5 font-semibold">Aisle</th>
                  <th className="px-3 py-2.5 font-semibold">Price</th>
                  <th className="px-3 py-2.5 font-semibold">Shelf state</th>
                  <th className="px-3 py-2.5 font-semibold">Qty</th>
                  <th className="px-3 py-2.5 font-semibold">Verified</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.items.map((item) => (
                  <tr key={item.storeProductId} className="hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/catalog/${item.storeProductId}`}
                        className="flex items-center gap-2.5"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                          {item.emoji}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            {item.name}
                          </span>
                          <span className="block text-[10px] text-muted">
                            {item.unitLabel} · {item.categoryName}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 font-mono text-[10px] text-muted">
                      {item.barcode ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {item.aisle} / {item.shelf}
                    </td>
                    <td className="px-3 py-3 font-medium">
                      {formatINR(item.pricePaise)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill tone={stateTone[item.stockState]}>
                        {stateLabel[item.stockState]}
                      </StatusPill>
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {item.qtyEstimate}
                    </td>
                    <td className="px-3 py-3 text-[10px] text-muted">
                      {item.lastVerifiedAt
                        ? timeAgo(item.lastVerifiedAt)
                        : "Never"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/admin/catalog/${item.storeProductId}`}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold text-forest hover:border-forest/30"
                      >
                        Edit <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        <Pagination
          basePath="/admin/catalog"
          page={data.page}
          pages={data.pages}
          params={{
            q: data.q || undefined,
            state: data.state || undefined,
            category: data.category || undefined,
          }}
        />
      </SectionCard>
    </div>
  );
}
