"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  LayoutDashboard,
  ScanLine,
  ShieldCheck,
  Store,
} from "lucide-react";
import type { AuthRole } from "@/db/schema";
import { orderOpsRoles, stockOpsRoles } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

type Item = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact: boolean;
};

export function StaffBottomNav({ role }: { role: AuthRole }) {
  const pathname = usePathname();

  const items: Item[] = [
    { href: "/staff", label: "Home", icon: LayoutDashboard, exact: true },
    { href: "/staff/scan", label: "Scan", icon: ScanLine, exact: false },
  ];

  if (stockOpsRoles.includes(role)) {
    items.push({
      href: "/staff/walk",
      label: "Walks",
      icon: ClipboardList,
      exact: false,
    });
  }

  if (orderOpsRoles.includes(role)) {
    items.push({
      href: "/staff/orders",
      label: "Orders",
      icon: Store,
      exact: false,
    });
  }

  if (role === "owner" || role === "manager") {
    items.push({
      href: "/admin",
      label: "Admin",
      icon: ShieldCheck,
      exact: false,
    });
  }

  return (
    <nav
      aria-label="Staff navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-cream/10 bg-forest pb-safe text-cream md:hidden"
    >
      <div
        className="mx-auto grid max-w-lg"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "min-touch flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition-colors",
                active ? "text-lime" : "text-cream/60 hover:text-cream",
              )}
            >
              <item.icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.9} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
