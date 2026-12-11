export type PlanId = "pilot" | "starter" | "growth" | "enterprise";

export type SubscriptionStatus =
  | "trial"
  | "active"
  | "past_due"
  | "suspended"
  | "cancelled";

export const planCatalog: {
  id: PlanId;
  name: string;
  price: string;
  cadence: string;
  tagline: string;
  seats: string;
  branches: string;
  features: string[];
  tone: string;
}[] = [
  {
    id: "pilot",
    name: "Pilot",
    price: "₹0",
    cadence: "founding pilot",
    tagline: "One neighbourhood store proving the model.",
    seats: "12 seats",
    branches: "1 branch",
    features: [
      "Verified stock + freshness",
      "Pickup checkout with counter payment",
      "Universal scanner",
      "Catalogue, inventory and audits",
      "Platform support",
    ],
    tone: "bg-lime/50 text-forest",
  },
  {
    id: "starter",
    name: "Starter",
    price: "₹4,999",
    cadence: "per month",
    tagline: "For a single busy supermarket.",
    seats: "20 seats",
    branches: "1 branch",
    features: [
      "Everything in Pilot",
      "CSV import / export",
      "Freshness verification photos",
      "Stock accuracy audits",
      "Email support",
    ],
    tone: "bg-sky-50 text-sky-700",
  },
  {
    id: "growth",
    name: "Growth",
    price: "₹12,999",
    cadence: "per month",
    tagline: "Multi-branch operators with a central team.",
    seats: "60 seats",
    branches: "Up to 5 branches",
    features: [
      "Everything in Starter",
      "Org-level usage analytics",
      "Branch-level role isolation",
      "Priority support queue",
      "Quarterly accuracy reviews",
    ],
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    cadence: "annual contract",
    tagline: "Regional chains with custom controls.",
    seats: "Unlimited seats",
    branches: "Unlimited branches",
    features: [
      "Everything in Growth",
      "SSO / individual accounts",
      "Custom pickup SLAs",
      "Dedicated success manager",
      "Security review support",
    ],
    tone: "bg-amber-50 text-amber-800",
  },
];

export const planIds = planCatalog.map((plan) => plan.id);

export const subscriptionStatuses: SubscriptionStatus[] = [
  "trial",
  "active",
  "past_due",
  "suspended",
  "cancelled",
];

export const subscriptionLabels: Record<SubscriptionStatus, string> = {
  trial: "Trial",
  active: "Active",
  past_due: "Past due",
  suspended: "Suspended",
  cancelled: "Cancelled",
};

export function planFeatures(plan: string) {
  return planCatalog.find((row) => row.id === plan)?.features ?? [];
}

export function planName(plan: string) {
  return planCatalog.find((row) => row.id === plan)?.name ?? plan;
}
