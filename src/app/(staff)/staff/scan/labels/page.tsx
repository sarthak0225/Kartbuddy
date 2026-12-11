import Link from "next/link";
import {
  ArrowLeft,
  Barcode,
  MapPin,
  QrCode as QrCodeIcon,
  ScanLine,
} from "lucide-react";
import { QrCode } from "@/components/qr-code";
import { PrintLabelsButton } from "@/components/print-labels-button";
import { getCatalog, getCategories } from "@/db/queries";
import { staffPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { aislePayload, productPayload } from "@/lib/qr";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shelf labels" };

export default async function ShelfLabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await requireStoreRole(staffPortalRoles);
  const params = await searchParams;
  const [categories, catalog] = await Promise.all([
    getCategories(session.storeId),
    getCatalog(session.storeId),
  ]);
  const selected =
    categories.find((category) => category.slug === params.category) ?? null;
  const visible = selected
    ? catalog.filter((item) => item.categorySlug === selected.slug)
    : catalog;
  const groups = categories
    .map((category) => ({
      category,
      items: visible.filter((item) => item.categorySlug === category.slug),
    }))
    .filter((group) => group.items.length > 0);
  const labelled = visible.filter((item) => item.barcode).length;

  return (
    <div className="kb-labels">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <Link
            href="/staff/scan"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Scanner
          </Link>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
            Shelf labels · {session.storeName}
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            Print the codes staff scan.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Aisle QRs open that aisle&apos;s shelf walk. Product QRs resolve to
            the exact SKU and stock state in this store. Stick them at eye
            level, replace faded labels, and keep barcode text readable.
          </p>
        </div>
        <PrintLabelsButton />
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5 print:hidden">
        <Link
          href="/staff/scan/labels"
          className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
            !selected
              ? "bg-forest text-cream"
              : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
          }`}
        >
          All aisles · {categories.length}
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/staff/scan/labels?category=${encodeURIComponent(category.slug)}`}
            className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              selected?.id === category.id
                ? "bg-forest text-cream"
                : "border border-line bg-cream text-muted hover:border-forest/30 hover:text-forest"
            }`}
          >
            {category.emoji} {category.name}
          </Link>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 rounded-2xl border border-line bg-cream/70 px-4 py-2.5 text-[11px] text-muted print:hidden">
        <span className="inline-flex items-center gap-1.5">
          <Barcode className="h-3.5 w-3.5 text-leaf" /> {labelled} product
          labels ready
        </span>
        <span className="inline-flex items-center gap-1.5">
          <QrCodeIcon className="h-3.5 w-3.5 text-leaf" /> {groups.length}{" "}
          aisle labels
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ScanLine className="h-3.5 w-3.5 text-leaf" /> Camera or manual entry
          reads both
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-line bg-cream/60 px-6 py-14 text-center">
          <p className="font-display text-xl font-semibold">
            Nothing to label here.
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add products and barcodes in the catalogue first, then come back to
            print shelf-ready labels.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {groups.map((group) => (
            <section key={group.category.id} className="kb-label-aisle">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">
                  {group.category.emoji} {group.category.name}
                </h2>
                <span className="text-[10px] text-muted">
                  {group.items.length} product
                  {group.items.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <article className="kb-label flex items-center gap-3 rounded-2xl border border-ink/15 bg-cream p-3.5 text-ink">
                  <div className="w-20 shrink-0 rounded-lg bg-white p-1.5">
                    <QrCode
                      value={aislePayload(group.category.slug)}
                      size={120}
                      label={`Aisle QR for ${group.category.name}`}
                      className="[&_svg]:h-auto [&_svg]:w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-leaf">
                      Aisle label
                    </p>
                    <p className="mt-0.5 font-display text-lg font-semibold leading-tight">
                      {group.category.name}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-muted">
                      <MapPin className="h-3 w-3" /> Scan to open shelf walk
                    </p>
                    <p className="mt-1.5 break-all font-mono text-[8px] text-muted">
                      {aislePayload(group.category.slug)}
                    </p>
                  </div>
                </article>

                {group.items.map((item) => (
                  <article
                    key={item.storeProductId}
                    className="kb-label flex items-center gap-3 rounded-2xl border border-ink/15 bg-cream p-3.5 text-ink"
                  >
                    <div className="w-20 shrink-0 rounded-lg bg-white p-1.5">
                      {item.barcode ? (
                        <QrCode
                          value={productPayload(item.barcode)}
                          size={120}
                          label={`Product QR for ${item.name}`}
                          className="[&_svg]:h-auto [&_svg]:w-full"
                        />
                      ) : (
                        <div className="grid aspect-square place-items-center rounded-md border border-dashed border-line px-1 text-center text-[7px] leading-tight text-muted">
                          Add barcode
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-leaf">
                        Product label
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] font-semibold leading-snug">
                        {item.emoji} {item.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {item.unitLabel} · {formatINR(item.pricePaise)}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted">
                        Aisle {item.aisle} / shelf {item.shelf}
                      </p>
                      {item.barcode ? (
                        <p className="mt-1 break-all font-mono text-[8px] text-muted">
                          {item.barcode}
                        </p>
                      ) : (
                        <p className="mt-1 text-[8px] font-semibold text-amber-700">
                          Barcode missing
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-line bg-cream/70 px-4 py-3 text-[10px] leading-relaxed text-muted print:hidden">
        Tip: print at 100% scale on A4 or A5 sticker sheets. The QR carries{" "}
        <span className="font-mono">KB-AISLE:</span> or{" "}
        <span className="font-mono">KB-PRODUCT:</span> payloads; the printed
        barcode is a fallback for manual entry. Labels are generated live from
        the current catalogue, so archived products never print.
      </div>
    </div>
  );
}
