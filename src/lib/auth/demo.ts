import type { AuthRole } from "@/db/schema";

export type DemoAccount = {
  key: string;
  name: string;
  role: AuthRole;
  pin: string;
  staffName?: string;
  phone?: string;
};

function pinFromEnv(key: string, fallback: string) {
  const value = process.env[key]?.trim();
  return value && /^\d{4,8}$/.test(value) ? value : fallback;
}

/**
 * Demo-only identities. Real deployments should replace these with individual
 * accounts, rotate every PIN, and set DEMO_MODE=false.
 */
export function getDemoAccounts(): DemoAccount[] {
  return [
    {
      key: "owner",
      name: "Ravi Kumar",
      role: "owner",
      pin: pinFromEnv("KARTBUDDY_OWNER_PIN", "1111"),
      staffName: "Ravi Kumar",
      phone: "+91 98450 11021",
    },
    {
      key: "manager",
      name: "Meera Nair",
      role: "manager",
      pin: pinFromEnv("KARTBUDDY_MANAGER_PIN", "2222"),
      staffName: "Meera Nair",
      phone: "+91 98450 11022",
    },
    {
      key: "stock",
      name: "Arjun Rao",
      role: "stock_associate",
      pin: pinFromEnv("KARTBUDDY_STOCK_PIN", "3333"),
      staffName: "Arjun Rao",
      phone: "+91 98450 11023",
    },
    {
      key: "picker",
      name: "Fatima Sheikh",
      role: "picker",
      pin: pinFromEnv("KARTBUDDY_PICKER_PIN", "4444"),
      staffName: "Fatima Sheikh",
      phone: "+91 98450 11024",
    },
    {
      key: "platform",
      name: "Kartbuddy Platform",
      role: "super_admin",
      pin: pinFromEnv("KARTBUDDY_SUPER_ADMIN_PIN", "9999"),
    },
  ];
}

export function demoModeEnabled() {
  return process.env.DEMO_MODE !== "false";
}
