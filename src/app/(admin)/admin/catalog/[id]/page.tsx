import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Archive,
  QrCode as QrCodeIcon,
} from "lucide-react";
import {
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { CatalogEditForm } from "@/components/admin/catalog-form";
import { ConfirmSubmit } from "@/components/admin/submit-buttons";
import { QrCode } from "@/components/qr-code";
import { archiveCatalogItemAction } from "@/app/(admin)/admin/actions";
import { getAdminCatalogItem } from "@/db/admin-queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { productPayload } from "@/lib/qr";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCatalogItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const session = await requireStoreRole(adminPortalRoles);
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const item = await getAdminCatalogItem(session.storeId, id);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/admin/catalog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Catalogue
      </Link>

      <div className="mt-3">
        <PageHeader
          eyebrow={item.categoryName}
          title={item.name}
          description={`${item.unitLabel} · ${item.aisle} / ${item.shelf} · verified ${
            item.lastVerifiedAt ? timeAgo(item.lastVerifiedAt) : "never"
          }`}
          actions={
            <Link
              href={`/shop/${item.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest hover:border-forest/30"
            >
              Storefront <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>

      {query.created ? (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          Product created and live on the storefront. Add its barcode if you
          skipped it.
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <SectionCard title="Edit product">
          <CatalogEditForm item={item} />
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Scanner code">
            <div className="px-5 py-4 text-center">
              {item.barcode ? (
                <>
                  <div className="mx-auto w-40 rounded-2xl bg-paper p-2">
                    <QrCode
                      value={productPayload(item.barcode)}
                      size={160}
                      label={`Product QR for ${item.name}`}
                      className="[&_svg]:h-auto [&_svg]:w-full"
                    />
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-muted">
                    {item.barcode}
                  </p>
                  <p className="mt-1 flex items-center justify-center gap-1.5 text-[10px] text-muted">
                    <QrCodeIcon className="h-3 w-3" /> Works in the staff scanner
                  </p>
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted">
                  No barcode attached yet. Add one in the editor, or print a
                  shelf label from the shelf walk.
                </p>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Stock posture">
            <div className="space-y-2 px-5 py-4 text-[11px]">
              <div className="flex justify-between">
                <span className="text-muted">Shelf state</span>
                <StatusPill
                  tone={
                    item.stockState === "in"
                      ? "emerald"
                      : item.stockState === "low"
                        ? "amber"
                        : "rose"
                  }
                >
                  {item.stockState}
                </StatusPill>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Estimate</span>
                <span className="font-semibold">{item.qtyEstimate} units</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Low threshold</span>
                <span className="font-semibold">{item.lowThreshold}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Freshness window</span>
                <span className="font-semibold">
                  {item.categoryTtlHours}h
                </span>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Archive product"
            description="Hidden from shoppers; history kept."
          >
            <form action={archiveCatalogItemAction} className="px-5 py-4">
              <input
                type="hidden"
                name="storeProductId"
                value={item.storeProductId}
              />
              <ConfirmSubmit
                message={`Archive ${item.name}? It will disappear from the storefront and shelf walks.`}
                pendingLabel="Archiving…"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                <Archive className="h-3.5 w-3.5" /> Archive product
              </ConfirmSubmit>
            </form>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
