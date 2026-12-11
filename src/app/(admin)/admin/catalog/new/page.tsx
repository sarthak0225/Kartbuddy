import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/admin/admin-ui";
import { CatalogCreateForm } from "@/components/admin/catalog-form";
import { getCategories } from "@/db/queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add product" };

export default async function NewCatalogItemPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const categories = await getCategories(session.storeId);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/admin/catalog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Catalogue
      </Link>
      <div className="mt-3">
        <PageHeader
          eyebrow="Catalogue"
          title="Add a product."
          description="Creates a store-scoped SKU with its first verified stock state. Barcodes must be unique across the platform."
        />
      </div>
      <SectionCard className="mt-5" title="Product details">
        <CatalogCreateForm categories={categories} />
      </SectionCard>
    </div>
  );
}
