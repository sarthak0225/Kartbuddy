import type { AuthRole } from "@/db/schema";

export const roleLabels: Record<AuthRole, string> = {
  super_admin: "Platform admin",
  owner: "Store owner",
  manager: "Store manager",
  stock_associate: "Stock associate",
  picker: "Order picker",
  customer: "Customer",
};

export const staffPortalRoles: AuthRole[] = [
  "owner",
  "manager",
  "stock_associate",
  "picker",
];

export const adminPortalRoles: AuthRole[] = ["owner", "manager"];

export const superAdminRoles: AuthRole[] = ["super_admin"];

export const orderOpsRoles: AuthRole[] = ["owner", "manager", "picker"];

export const stockOpsRoles: AuthRole[] = [
  "owner",
  "manager",
  "stock_associate",
];

export function canAccess(
  role: AuthRole,
  allowed: readonly AuthRole[],
): boolean {
  return allowed.includes(role);
}

export function roleHome(role: AuthRole): string {
  switch (role) {
    case "super_admin":
      return "/super-admin";
    case "owner":
    case "manager":
      return "/admin";
    case "stock_associate":
      return "/staff/walk";
    case "picker":
      return "/staff/orders";
    case "customer":
    default:
      return "/";
  }
}

export function canUseAdmin(role: AuthRole): boolean {
  return canAccess(role, adminPortalRoles);
}

export function canUseStaff(role: AuthRole): boolean {
  return canAccess(role, staffPortalRoles);
}
