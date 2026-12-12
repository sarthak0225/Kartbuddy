import { StaffBottomNav } from "@/components/staff-bottom-nav";
import { StaffNav } from "@/components/staff-nav";
import { staffPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";

export const metadata = {
  title: { default: "Staff", template: "%s · Kartbuddy Staff" },
};

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStoreRole(staffPortalRoles);

  return (
    <div className="min-h-dvh bg-[#f3f0e5] pb-nav md:pb-0">
      <StaffNav
        storeName={
          session.storeName
            ? `${session.storeName}${session.storeLocality ? ` · ${session.storeLocality}` : ""}`
            : "Pilot store"
        }
        accountName={session.name}
        role={session.role}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
        <p className="border-t border-line/70 pt-4 text-[11px] leading-relaxed text-muted">
          Kartbuddy staff · actions are logged with your account and a server
          timestamp. Session limited to {session.storeName ?? "this store"}.
        </p>
      </footer>
      <StaffBottomNav role={session.role} />
    </div>
  );
}
