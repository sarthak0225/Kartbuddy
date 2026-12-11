import { AdminNav } from "@/components/admin-nav";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const metadata = {
  title: { default: "Admin", template: "%s · Kartbuddy Admin" },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStoreRole(adminPortalRoles);

  return (
    <div className="flex min-h-screen bg-[#f3f0e5]">
      <AdminNav
        accountName={session.name}
        role={session.role}
        storeName={session.storeName ?? "Pilot store"}
      />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
