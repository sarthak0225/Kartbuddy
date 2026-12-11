import type { OrderStatus } from "@/db/schema";
import { orderStatusLabel, orderStatusStyles } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export function OrderStatusChip({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset",
        orderStatusStyles[status],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {orderStatusLabel[status]}
    </span>
  );
}
