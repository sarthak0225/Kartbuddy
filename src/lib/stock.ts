import type { StockState } from "@/db/schema";
import { timeAgo } from "./utils";

export type StockTone = "in" | "low" | "out" | "stale";

export type StockView = {
  tone: StockTone;
  label: string;
  shortLabel: string;
  detail: string;
  verifiedAt: Date | null;
  isStale: boolean;
};

type StockInput = {
  stockState: StockState;
  lastVerifiedAt: Date | string | null;
};

type CategoryInput = {
  isFresh: boolean;
  ttlHours: number;
};

/**
 * Stock confidence rules:
 * - Out of stock is always out.
 * - Low stock is honest for its TTL.
 * - In stock decays to "check before you go" once the shelf verification is older
 *   than the category TTL. We never silently keep a green badge forever.
 */
export function getStockView(
  item: StockInput,
  category: CategoryInput,
): StockView {
  const verifiedAt = item.lastVerifiedAt
    ? new Date(item.lastVerifiedAt)
    : null;
  const ageHours = verifiedAt
    ? (Date.now() - verifiedAt.getTime()) / 3_600_000
    : Number.POSITIVE_INFINITY;
  const isStale = !verifiedAt || ageHours > category.ttlHours;

  if (item.stockState === "out") {
    return {
      tone: "out",
      label: "Out of stock",
      shortLabel: "Out",
      detail: verifiedAt ? `Confirmed ${timeAgo(verifiedAt)}` : "Not available",
      verifiedAt,
      isStale: false,
    };
  }

  if (isStale) {
    return {
      tone: "stale",
      label: "Check before you go",
      shortLabel: "Check stock",
      detail: verifiedAt
        ? `Last verified ${timeAgo(verifiedAt)}`
        : "Not verified yet",
      verifiedAt,
      isStale: true,
    };
  }

  if (item.stockState === "low") {
    return {
      tone: "low",
      label: "Few left",
      shortLabel: "Few left",
      detail: `Verified ${timeAgo(verifiedAt)}`,
      verifiedAt,
      isStale: false,
    };
  }

  return {
    tone: "in",
    label: "In stock",
    shortLabel: "In stock",
    detail: `Verified ${timeAgo(verifiedAt)}`,
    verifiedAt,
    isStale: false,
  };
}

export const stockToneStyles: Record<
  StockTone,
  { badge: string; dot: string; text: string; panel: string }
> = {
  in: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    panel: "border-emerald-200 bg-emerald-50/70",
  },
  low: {
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-700",
    panel: "border-amber-200 bg-amber-50/70",
  },
  out: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
    text: "text-rose-700",
    panel: "border-rose-200 bg-rose-50/70",
  },
  stale: {
    badge: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
    text: "text-stone-600",
    panel: "border-stone-200 bg-stone-50",
  },
};

export const categoryTints: Record<
  string,
  { tile: string; chip: string; soft: string }
> = {
  green: {
    tile: "bg-[#e7f0d8]",
    chip: "bg-[#dcebcf] text-[#29521c]",
    soft: "from-[#eef5e3] to-[#dcebcf]",
  },
  sky: {
    tile: "bg-[#e3f0f7]",
    chip: "bg-[#d8ebf5] text-[#194b63]",
    soft: "from-[#eef7fb] to-[#d8ebf5]",
  },
  amber: {
    tile: "bg-[#f8ecd5]",
    chip: "bg-[#f6e5c8] text-[#6b4413]",
    soft: "from-[#fcf4e4] to-[#f6e5c8]",
  },
  rose: {
    tile: "bg-[#f8e3e1]",
    chip: "bg-[#f5d9d6] text-[#712a28]",
    soft: "from-[#fbecea] to-[#f5d9d6]",
  },
  sand: {
    tile: "bg-[#f1e9d8]",
    chip: "bg-[#ece0c8] text-[#5a4626]",
    soft: "from-[#f6efe2] to-[#ece0c8]",
  },
  violet: {
    tile: "bg-[#ece7f6]",
    chip: "bg-[#e4ddf3] text-[#4a3672]",
    soft: "from-[#f3effb] to-[#e4ddf3]",
  },
  slate: {
    tile: "bg-[#e8ecea]",
    chip: "bg-[#dfe6e2] text-[#34473e]",
    soft: "from-[#eff3f1] to-[#dfe6e2]",
  },
  teal: {
    tile: "bg-[#e0efea]",
    chip: "bg-[#d4e9e2] text-[#1d5143]",
    soft: "from-[#ecf6f2] to-[#d4e9e2]",
  },
};

export function tintFor(tint: string | undefined) {
  return categoryTints[tint ?? "green"] ?? categoryTints.green;
}
