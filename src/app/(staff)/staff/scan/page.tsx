import { eq } from "drizzle-orm";
import { ScanLine } from "lucide-react";
import { ScanConsole } from "@/components/scan-console";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getCategories, getOrders } from "@/db/queries";
import { staffPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scan" };

export default async function StaffScanPage() {
  const session = await requireStoreRole(staffPortalRoles);
  const [orders, categories, firstProduct] = await Promise.all([
    getOrders(session.storeId),
    getCategories(session.storeId),
    db
      .select({ barcode: products.barcode })
      .from(products)
      .where(eq(products.slug, "tomatoes"))
      .limit(1),
  ]);

  const readyOrder =
    orders.find((order) => order.status === "ready") ?? orders[0] ?? null;
  const firstCategory = categories[0] ?? null;
  const barcode =
    firstProduct[0]?.barcode ??
    (await db
      .select({ barcode: products.barcode })
      .from(products)
      .where(eq(products.slug, "amul-taaza-milk"))
      .limit(1))[0]?.barcode ??
    null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
            Staff scanner · {session.storeName}
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            One scanner. Every code.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Verify pickup barcodes, jump to aisle shelf walks, and identify
            products by EAN-13, EAN-8 or UPC barcode. Payment and handover are
            separate, server-validated steps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/staff/orders"
            className="rounded-full border border-line bg-cream px-4 py-2.5 text-xs font-semibold text-forest hover:border-forest/30"
          >
            Order queue
          </Link>
          <Link
            href="/staff/scan/labels"
            className="rounded-full border border-line bg-cream px-4 py-2.5 text-xs font-semibold text-forest hover:border-forest/30"
          >
            Print labels
          </Link>
          <Link
            href="/staff/walk"
            className="rounded-full border border-line bg-cream px-4 py-2.5 text-xs font-semibold text-forest hover:border-forest/30"
          >
            Shelf walks
          </Link>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 rounded-2xl border border-line bg-cream/70 px-4 py-2.5 text-[11px] text-muted">
        <ScanLine className="h-3.5 w-3.5 text-leaf" />
        Camera access needs HTTPS in production. Manual entry always works.
      </div>

      <div className="mt-5">
        <ScanConsole
          sampleBarcode={barcode}
          samplePickup={readyOrder?.publicId ?? "KB-8F2K1A"}
          sampleAisle={firstCategory?.slug ?? "produce"}
          canOperateOrders={["owner", "manager", "picker"].includes(
            session.role,
          )}
        />
      </div>
    </div>
  );
}
