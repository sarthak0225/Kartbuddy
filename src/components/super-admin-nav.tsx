"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CreditCard,
  FileClock,
  Gauge,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  Store,
  TrendingUp,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { KartbuddyMark } from "@/components/logo";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Platform",
    links: [
      { href: "/super-admin", label: "Overview", icon: Gauge, exact: true },
      { href: "/super-admin/usage", label: "Usage analytics", icon: TrendingUp },
      { href: "/super-admin/health", label: "Platform health", icon: Activity },
    ],
  },
  {
    label: "Tenants",
    links: [
      {
        href: "/super-admin/organizations",
        label: "Organizations",
        icon: Building2,
      },
      { href: "/super-admin/stores", label: "Branches", icon: Store },
      { href: "/super-admin/plans", label: "Plans & billing", icon: CreditCard },
    ],
  },
  {
    label: "Trust",
    links: [
      { href: "/super-admin/support", label: "Support", icon: LifeBuoy },
      { href: "/super-admin/audit", label: "System audit", icon: FileClock },
    ],
  },
];

export function SuperAdminNav({ accountName }: { accountName: string }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col bg-[#1c1917] text-cream lg:flex">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-cream/10 px-5 py-5">
            <Link href="/super-admin" className="flex items-center gap-2.5">
              <KartbuddyMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold">
                Kartbuddy
              </span>
            </Link>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-lime/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-lime">
              <ShieldCheck className="h-3 w-3" /> Platform console
            </p>
            <p className="mt-3 text-[10px] text-cream/40">{accountName}</p>
          </div>

          <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
            {groups.map((group) => (
              <div key={group.label} className="mb-5">
                <p className="px-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-cream/30">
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
                          : "text-cream/55 hover:bg-cream/5 hover:text-cream",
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
              href="/"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium text-cream/55 transition-colors hover:bg-cream/5 hover:text-cream"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Open storefront
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-medium text-cream/55 transition-colors hover:bg-rose-400/10 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="sticky top-0 z-40 bg-[#1c1917] text-cream lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/super-admin" className="flex items-center gap-2">
            <KartbuddyMark className="h-7 w-7" />
            <span className="font-display text-base font-semibold">
              Kartbuddy
            </span>
            <span className="rounded-full bg-lime/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-lime">
              Platform
            </span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Sign out"
              className="grid h-8 w-8 place-items-center rounded-full border border-cream/15 text-cream/70"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
        <div className="no-scrollbar overflow-x-auto border-t border-cream/10 px-3 py-2">
          <div className="flex gap-1">
            {groups.flatMap((group) => group.links).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
                  isActive(link.href, link.exact)
                    ? "bg-cream/10 text-lime"
                    : "text-cream/55",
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
