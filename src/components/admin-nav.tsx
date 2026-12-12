"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BellRing,
  Boxes,
  ClipboardCheck,
  Database,
  FileClock,
  LayoutDashboard,
  LogOut,
  Package,
  ScanLine,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { KartbuddyMark } from "@/components/logo";
import type { AuthRole } from "@/db/schema";
import { roleLabels } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Operate",
    links: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { href: "/admin/catalog", label: "Catalogue", icon: Package },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
    ],
  },
  {
    label: "Trust",
    links: [
      { href: "/admin/verification", label: "Verification", icon: ClipboardCheck },
      { href: "/admin/audits", label: "Stock audits", icon: ShieldCheck },
      { href: "/admin/audit-log", label: "Audit log", icon: FileClock },
      { href: "/admin/alerts", label: "Alerts", icon: BellRing },
    ],
  },
  {
    label: "Manage",
    links: [
      { href: "/admin/team", label: "Team", icon: Users },
      { href: "/admin/settings", label: "Store settings", icon: Settings },
      { href: "/admin/data", label: "Import / export", icon: Database },
    ],
  },
];

export function AdminNav({
  accountName,
  role,
  storeName,
}: {
  accountName: string;
  role: AuthRole;
  storeName: string;
}) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <>
      <aside className="hidden w-60 shrink-0 flex-col bg-ink text-cream lg:flex">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-cream/10 px-5 py-5">
            <Link href="/admin" className="flex items-center gap-2.5">
              <KartbuddyMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold">
                Kartbuddy
              </span>
              <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-lime">
                Admin
              </span>
            </Link>
            <div className="mt-4 rounded-2xl bg-cream/5 px-3.5 py-3">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cream/40">
                Store
              </p>
              <p className="mt-1 text-xs font-semibold">{storeName}</p>
              <p className="mt-0.5 text-[10px] text-cream/45">
                {accountName} · {roleLabels[role]}
              </p>
            </div>
          </div>

          <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
            {groups.map((group) => (
              <div key={group.label} className="mb-5">
                <p className="px-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-cream/35">
                  {group.label}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {group.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12px] font-medium transition-colors",
                        isActive(link.href, link.exact)
                          ? "bg-lime/15 text-lime"
                          : "text-cream/60 hover:bg-cream/5 hover:text-cream",
                      )}
                    >
                      <link.icon className="h-4 w-4" />
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-cream/10 p-3">
            <Link
              href="/staff"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium text-cream/60 transition-colors hover:bg-cream/5 hover:text-cream"
            >
              <ScanLine className="h-3.5 w-3.5" /> Staff workspace
              <ArrowUpRight className="ml-auto h-3 w-3" />
            </Link>
            <Link
              href="/"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium text-cream/60 transition-colors hover:bg-cream/5 hover:text-cream"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Open storefront
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium text-cream/60 transition-colors hover:bg-rose-400/10 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="sticky top-0 z-40 bg-ink text-cream lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/admin" className="flex items-center gap-2">
            <KartbuddyMark className="h-7 w-7" />
            <span className="font-display text-base font-semibold">
              Kartbuddy
            </span>
            <span className="rounded-full bg-lime/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-lime">
              Admin
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-cream/50">{accountName}</span>
            <form action={logoutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                className="grid h-10 w-10 place-items-center rounded-full border border-cream/15 text-cream/70"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
        <div className="no-scrollbar overflow-x-auto border-t border-cream/10 px-3 py-2">
          <div className="flex gap-1">
            {groups.flatMap((group) => group.links).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold transition-colors",
                  isActive(link.href, link.exact)
                    ? "bg-cream/10 text-lime"
                    : "text-cream/60",
                )}
              >
                <link.icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
