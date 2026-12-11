import { SuperAdminNav } from "@/components/super-admin-nav";
import { requireSuperAdmin } from "@/lib/auth/session";

export const metadata = {
  title: { default: "Platform", template: "%s · Kartbuddy Platform" },
};

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSuperAdmin();

  return (
    <div className="flex min-h-screen bg-[#f3f0e5]">
      <SuperAdminNav accountName={session.name} />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
