import { cn } from "@/lib/utils";
import { getStockView, stockToneStyles } from "@/lib/stock";
import type { StockState } from "@/db/schema";
import { timeAgo } from "@/lib/utils";

type Props = {
  item: { stockState: StockState; lastVerifiedAt: Date | string | null };
  isFresh: boolean;
  ttlHours: number;
  size?: "sm" | "md";
  showDetail?: boolean;
  className?: string;
};

export function StockBadge({
  item,
  isFresh,
  ttlHours,
  size = "sm",
  showDetail = false,
  className,
}: Props) {
  const view = getStockView(item, { isFresh, ttlHours });
  const styles = stockToneStyles[view.tone];

  return (
    <span
      title={view.detail}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset",
        styles.badge,
        size === "sm"
          ? "px-2.5 py-1 text-[11px]"
          : "px-3 py-1.5 text-xs",
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          styles.dot,
          view.tone === "in" && "soft-pulse",
        )}
      />
      {view.shortLabel}
      {showDetail && view.verifiedAt ? (
        <span className="font-normal opacity-70">
          · {timeAgo(view.verifiedAt)}
        </span>
      ) : null}
    </span>
  );
}
