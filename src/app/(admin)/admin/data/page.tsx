import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowRight,
  Database,
  FileSpreadsheet,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { PageHeader, SectionCard } from "@/components/admin/admin-ui";
import { InventoryImportForm } from "@/components/admin/import-form";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Import / export" };

export default async function AdminDataPage() {
  await requireStoreRole(adminPortalRoles);

  return (
    <div>
      <PageHeader
        eyebrow="Data"
        title="Move data without losing trust."
        description="Exports reflect the store-scoped database at request time. Imports are validated row by row and always write an auditable inventory event."
      />

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <SectionCard title="Export" description="CSV download · current data">
          <div className="space-y-2 px-5 py-4">
            <Link
              href="/api/admin/export?type=catalog"
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper/40 px-4 py-3 transition-colors hover:border-forest/30"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/50 text-forest">
                <FileSpreadsheet className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold">
                  Catalogue & stock
                </span>
                <span className="block text-[10px] text-muted">
                  barcode, price, state, quantity, aisle, shelf
                </span>
              </span>
              <ArrowDownToLine className="h-4 w-4 text-forest" />
            </Link>
            <Link
              href="/api/admin/export?type=orders"
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper/40 px-4 py-3 transition-colors hover:border-forest/30"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
                <Database className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold">Pickup orders</span>
                <span className="block text-[10px] text-muted">
                  order, customer, status, payment, pickup, total
                </span>
              </span>
              <ArrowDownToLine className="h-4 w-4 text-forest" />
            </Link>
          </div>
          <p className="border-t border-line/70 px-5 py-3 text-[10px] leading-relaxed text-muted">
            Exports are authorised against your signed-in store. No customer
            phone numbers are exposed to other branches.
          </p>
        </SectionCard>

        <SectionCard
          title="Import inventory"
          description="Update stock by barcode"
        >
          <InventoryImportForm />
        </SectionCard>
      </div>

      <SectionCard className="mt-5" title="CSV format">
        <div className="space-y-3 px-5 py-4 text-[11px] leading-relaxed text-muted">
          <p>
            Header names are case-insensitive.{" "}
            <code className="rounded bg-paper px-1">barcode</code> and{" "}
            <code className="rounded bg-paper px-1">state</code> are required;
            <code className="ml-1 rounded bg-paper px-1">qty</code> and{" "}
            <code className="rounded bg-paper px-1">price</code> are optional.
            State must be <code className="rounded bg-paper px-1">in</code>,{" "}
            <code className="rounded bg-paper px-1">low</code> or{" "}
            <code className="rounded bg-paper px-1">out</code>.
          </p>
          <pre className="overflow-x-auto rounded-xl bg-ink px-4 py-3 font-mono text-[10px] leading-relaxed text-lime">
{`barcode,state,qty,price
8901234567890,in,18,42.00
8901234567891,low,2,35.50
8901234567892,out,0,`}
          </pre>
          <p className="flex items-center gap-1.5 text-[10px]">
            <ShieldCheck className="h-3.5 w-3.5 text-leaf" /> Unknown barcodes
            and malformed rows are skipped, never guessed.
          </p>
        </div>
      </SectionCard>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Link
          href="/admin/catalog"
          className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-4 py-3 text-xs font-semibold text-forest hover:border-forest/30"
        >
          <Upload className="h-4 w-4 text-leaf" /> Manage catalogue
          <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted" />
        </Link>
        <Link
          href="/admin/audit-log?kind=inventory"
          className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-4 py-3 text-xs font-semibold text-forest hover:border-forest/30"
        >
          <ShieldCheck className="h-4 w-4 text-leaf" /> View import history
          <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted" />
        </Link>
      </div>
    </div>
  );
}
