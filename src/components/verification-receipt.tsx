import { ShieldCheck } from "lucide-react";
import type { CatalogItem, WalkWithCategory } from "@/db/queries";
import { getStockView, stockToneStyles } from "@/lib/stock";
import { formatTime, timeAgo } from "@/lib/utils";
import type { Store } from "@/db/schema";

type Props = {
  store: Store;
  walk: WalkWithCategory;
  items: CatalogItem[];
};

function isToday(date: Date) {
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}

export function VerificationReceipt({ store, walk, items }: Props) {
  return (
    <div className="relative">
      <div className="absolute -right-3 -top-3 h-full w-full rotate-2 rounded-4xl border border-line bg-[#ece5d4]" />
      <div className="relative rotate-[-1deg] rounded-4xl border border-line bg-cream p-5 shadow-lift sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf">
              Shelf check · {walk.categoryEmoji} {walk.categoryName}
            </p>
            <p className="mt-1 font-display text-xl font-semibold leading-tight">
              {store.name} · {store.locality}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="soft-pulse h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-paper/80 px-3.5 py-2.5 text-xs">
          <span className="text-muted">
            {isToday(walk.checkedAt) ? "Today" : "Last check"},{" "}
            <span className="font-semibold text-ink">
              {formatTime(walk.checkedAt)}
            </span>
          </span>
          <span className="text-muted">{timeAgo(walk.checkedAt)}</span>
        </div>

        <div className="my-4 border-t border-dashed border-line" />

        <ul className="space-y-3">
          {items.slice(0, 3).map((item) => {
            const view = getStockView(item, {
              isFresh: item.categoryIsFresh,
              ttlHours: item.categoryTtlHours,
            });
            const styles = stockToneStyles[view.tone];
            return (
              <li key={item.storeProductId} className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                  {item.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-muted">
                    {item.unitLabel} · Aisle {item.aisle}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold ${styles.text}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
                  {view.shortLabel}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="my-4 border-t border-dashed border-line" />

        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-leaf" />
              Checked by {walk.checkedBy}
            </p>
            <p className="mt-1 text-[10px] text-muted">
              Walk note: {walk.note ?? "Shelf confirmed by store staff."}
            </p>
          </div>
          <div
            className="h-9 w-20 shrink-0 rounded-sm opacity-70"
            aria-hidden="true"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #16241c 0 2px, transparent 2px 5px, #16241c 5px 6px, transparent 6px 10px)",
            }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 text-[9px] font-medium uppercase tracking-[0.16em] text-muted/70">
          <span>Verification #{walk.categoryName.slice(0, 2).toUpperCase()}-{formatTime(walk.checkedAt).replace(/[^0-9]/g, "").slice(0, 4)}</span>
          <span>Kartbuddy verified</span>
        </div>

        <div className="absolute -bottom-5 -right-2 rotate-[-8deg] rounded-full border-2 border-forest/25 bg-lime px-3.5 py-2 text-center shadow-soft">
          <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-forest/60">
            Verified
          </p>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-forest">
            Today
          </p>
        </div>
      </div>
    </div>
  );
}
