import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Clock3,
  ShieldCheck,
} from "lucide-react";
import { LiveShelfPhoto } from "@/components/live-shelf-photo";
import { StockBadge } from "@/components/stock-badge";
import { SubmitButton } from "@/components/submit-button";
import { getStore, getWalkCategory } from "@/db/queries";
import { photoStatusLabel, photoStatusTone } from "@/lib/photo";
import { getStockView, tintFor } from "@/lib/stock";
import { cn, formatTime, friendlyWhen, timeAgo } from "@/lib/utils";
import { logShelfWalkAction, updateStockAction } from "../../actions";

export const dynamic = "force-dynamic";

const stateOptions = [
  { value: "in", label: "In" },
  { value: "low", label: "Low" },
  { value: "out", label: "Out" },
] as const;

export default async function StaffWalkCategoryPage({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const { categorySlug } = await params;
  const store = await getStore();
  if (!store) notFound();

  const data = await getWalkCategory(store.id, categorySlug);
  if (!data) notFound();

  const { category, items, walk } = data;
  const tint = tintFor(category.tint);
  const lastCheckedHours = walk
    ? (Date.now() - walk.checkedAt.getTime()) / 3_600_000
    : Number.POSITIVE_INFINITY;
  const needsCheck = lastCheckedHours > category.ttlHours;
  const inCount = items.filter((item) => item.stockState === "in").length;
  const lowCount = items.filter((item) => item.stockState === "low").length;
  const outCount = items.filter((item) => item.stockState === "out").length;

  return (
    <div>
      <Link
        href="/staff/walk"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All shelf walks
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span
            className={`grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-3xl ${tint.tile}`}
          >
            {category.emoji}
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
              {store.name} · Shelf walk
            </p>
            <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">
              {category.name}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {items.length} items · {inCount} in stock, {lowCount} low,{" "}
              {outCount} out
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ring-1 ring-inset",
              needsCheck
                ? "bg-amber-50 text-amber-700 ring-amber-200"
                : "bg-emerald-50 text-emerald-700 ring-emerald-200",
            )}
          >
            {needsCheck ? (
              <Clock3 className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {needsCheck ? "Past its window" : "Within window"}
          </span>
          <Link
            href={`/shop?category=${category.slug}`}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-semibold text-forest transition-colors hover:bg-forest hover:text-cream"
          >
            Shopper view <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.45fr_0.55fr] lg:items-start">
        <div className="overflow-hidden rounded-3xl border border-line bg-cream">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">On the shelf</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Tap a state only where something changed. Each tap logs a
                timestamped event.
              </p>
            </div>
            <span className="rounded-full bg-paper px-2.5 py-1 text-[10px] font-semibold text-muted">
              {items.length} items
            </span>
          </div>

          <ul className="divide-y divide-line/60">
            {items.map((item) => {
              const view = getStockView(item, {
                isFresh: item.categoryIsFresh,
                ttlHours: item.categoryTtlHours,
              });
              return (
                <li
                  key={item.storeProductId}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-paper text-xl">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {item.unitLabel} · Aisle {item.aisle} · {view.detail}
                    </p>
                  </div>

                  <form
                    action={updateStockAction}
                    className="ml-auto flex items-center rounded-full border border-line bg-paper/60 p-0.5"
                  >
                    <input
                      type="hidden"
                      name="storeProductId"
                      value={item.storeProductId}
                    />
                    {stateOptions.map((option) => {
                      const active = item.stockState === option.value;
                      return (
                        <button
                          key={option.value}
                          type="submit"
                          name="state"
                          value={option.value}
                          className={cn(
                            "min-h-10 rounded-full px-3 py-2 text-[10px] font-bold transition-colors",
                            active && option.value === "in"
                              ? "bg-forest text-cream"
                              : active && option.value === "low"
                                ? "bg-amber-500 text-white"
                                : active && option.value === "out"
                                  ? "bg-rose-500 text-white"
                                  : "text-muted hover:text-ink",
                          )}
                          aria-pressed={active}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </form>
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <form
            action={logShelfWalkAction}
            className="rounded-3xl border border-line bg-cream p-5"
          >
            <input type="hidden" name="categoryId" value={category.id} />
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-leaf">
              Log a shelf check
            </p>
            <h2 className="mt-1 text-xl font-semibold">Refresh this aisle</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              A walk updates the timestamp on all {items.length} items in{" "}
              {category.name.toLowerCase()} and records who checked it.
            </p>

            <div className="mt-4">
              <LiveShelfPhoto />
            </div>

            <label className="mt-3 block">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Walk note (optional)
              </span>
              <textarea
                name="note"
                rows={3}
                maxLength={300}
                placeholder="e.g. Morning bake on shelf, greens crisp, mangoes ripe…"
                className="mt-1.5 w-full resize-none rounded-2xl border border-line bg-paper/50 px-3 py-2.5 text-xs outline-none transition-colors placeholder:text-muted/60 focus:border-forest/30 focus:bg-cream"
              />
            </label>

            <div className="mt-3">
              <SubmitButton pendingLabel="Logging the walk…">
                <ShieldCheck className="h-4 w-4" />
                Log walk for {category.name}
              </SubmitButton>
            </div>

            <p className="mt-2.5 text-center text-[10px] leading-relaxed text-muted">
              Shoppers see the new timestamp immediately. A live photo goes to
              review before it is shown.
            </p>
          </form>

          <div className="rounded-3xl border border-line bg-cream p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Last walk</h2>
              <Camera className="h-4 w-4 text-muted" />
            </div>
            {walk ? (
              <>
                <p className="mt-2 text-xs font-medium">
                  {friendlyWhen(walk.checkedAt)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {walk.checkedBy} · {timeAgo(walk.checkedAt)}
                </p>
                {walk.note ? (
                  <p className="mt-2.5 rounded-2xl bg-paper/70 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
                    “{walk.note}”
                  </p>
                ) : null}
                {walk.photoUrl ? (
                  <>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                          walk.photoStatus
                            ? photoStatusTone[walk.photoStatus]
                            : "bg-stone-100 text-stone-600 ring-stone-200"
                        }`}
                      >
                        {walk.photoStatus
                          ? photoStatusLabel[walk.photoStatus]
                          : "Unreviewed"}
                      </span>
                      {walk.photoCapturedAt ? (
                        <span className="inline-flex items-center gap-1 text-[9px] text-muted">
                          <Camera className="h-3 w-3" /> Live capture at{" "}
                          {formatTime(walk.photoCapturedAt)}
                        </span>
                      ) : null}
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={walk.photoUrl}
                      alt={`${category.name} shelf`}
                      loading="lazy"
                      decoding="async"
                      width={640}
                      height={360}
                      className="mt-2 h-32 w-full rounded-2xl object-cover"
                    />
                  </>
                ) : (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-muted">
                    <Camera className="h-3 w-3" /> No photo attached to this
                    walk
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2 text-xs text-muted">
                No walk logged yet. Be the first to make this aisle legible.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-line bg-cream p-5">
            <h2 className="text-sm font-semibold">What shoppers see</h2>
            <ul className="mt-3 space-y-2.5">
              {items.slice(0, 3).map((item) => (
                <li key={item.storeProductId} className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-sm">
                    {item.emoji}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium">
                    {item.name}
                  </span>
                  <StockBadge
                    item={item}
                    isFresh={item.categoryIsFresh}
                    ttlHours={item.categoryTtlHours}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              Stock badges decay automatically after {category.ttlHours} hours.
              A fresh walk resets the clock for the whole aisle.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
