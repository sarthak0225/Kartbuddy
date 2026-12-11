"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  ScanLine,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { KartbuddyMark } from "@/components/logo";
import type { AuthRole } from "@/db/schema";
import { roleLabels } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const links = [
  { href: "/staff", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/staff/scan", label: "Scan", icon: ScanLine, exact: false },
  { href: "/staff/walk", label: "Shelf walks", icon: ClipboardList, exact: false },
  { href: "/staff/orders", label: "Orders", icon: Store, exact: false },
];

export function StaffNav({
  storeName,
  accountName,
  role,
}: {
  storeName: string;
  accountName: string;
  role: AuthRole;
}) {
  const pathname = usePathname();
  const isManager = role === "owner" || role === "manager";

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 bg-forest text-cream">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/staff" className="flex shrink-0 items-center gap-2.5">
          <KartbuddyMark className="h-8 w-8" />
          <span className="font-display text-lg font-semibold">Kartbuddy</span>
          <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-lime">
            Staff
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                isActive(link.href, link.exact)
                  ? "bg-cream/10 text-lime"
                  : "text-cream/65 hover:bg-cream/5 hover:text-cream",
              )}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </Link>
          ))}
          {isManager ? (
            <Link
              href="/admin"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-cream/10 text-lime"
                  : "text-cream/65 hover:bg-cream/5 hover:text-cream",
              )}
            >
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right lg:block">
            <p className="text-[11px] font-semibold leading-tight">{accountName}</p>
            <p className="text-[10px] text-cream/45">{storeName}</p>
          </div>
          <span className="hidden rounded-full border border-cream/15 px-2 py-1 text-[9px] font-semibold text-cream/60 sm:inline">
            {roleLabels[role]}
          </span>
          <Link
            href="/"
            aria-label="Open storefront"
            className="grid h-8 w-8 place-items-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-cream/30 hover:text-cream"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Sign out"
              className="grid h-8 w-8 place-items-center rounded-full border border-cream/15 text-cream/70 transition-colors hover:border-rose-300/40 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-cream/10 md:hidden">
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors",
                isActive(link.href, link.exact)
                  ? "bg-cream/10 text-lime"
                  : "text-cream/60 hover:text-cream",
              )}
            >
              <link.icon className="h-3.5 w-3.5" />
              {link.label}
            </Link>
          ))}
          {isManager ? (
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-cream/60 hover:text-cream"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </Link>
          ) : null}
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 px-2 text-[10px] text-cream/40">
            <UserRound className="h-3 w-3" /> {roleLabels[role]}
          </span>
        </div>
      </div>
    </header>
  );
}
