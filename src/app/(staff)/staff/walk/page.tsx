import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock3,
  Eye,
  ListChecks,
} from "lucide-react";
import { getStore, getStoreHealth } from "@/db/queries";
import { tintFor } from "@/lib/stock";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shelf walks" };

export default async function StaffWalkPage() {
  const store = await getStore();
  if (!store) {
    return (
      <div className="rounded-3xl border border-line bg-cream p-10 text-center">
        <h1 className="text-2xl font-semibold">No pilot store found</h1>
        <p className="mt-2 text-sm text-muted">Run npm run db:setup first.</p>
      </div>
    );
  }

  const health = await getStoreHealth(store.id);
  const sorted = [...health.categoryHealth].sort((a, b) => {
    const aNeeds = a.staleCount > 0 ? 0 : 1;
    const bNeeds = b.staleCount > 0 ? 0 : 1;
    if (aNeeds !== bNeeds) return aNeeds - bNeeds;
    return (
      (a.lastWalk?.checkedAt.getTime() ?? 0) -
      (b.lastWalk?.checkedAt.getTime() ?? 0)
    );
  });
  const withinWindow = health.categoryHealth.filter(
    (row) => row.staleCount === 0,
  ).length;
  const latestWalk = health.categoryHealth
    .map((row) => row.lastWalk)
    .filter((walk): walk is NonNullable<typeof walk> => Boolean(walk))
    .sort((a, b) => b.checkedAt.getTime() - a.checkedAt.getTime())[0];

  return (
    <div>
      <Link
        href="/staff"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
            Shelf walks
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            Make the shelf legible.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Confirm the aisle, flag what changed, and log one photo. Every walk
            refreshes the timestamp shoppers see — no per-item photography.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl border border-line bg-cream px-4 py-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              Within window
            </p>
            <p className="mt-1 font-display text-xl font-semibold">
              {withinWindow}
              <span className="text-sm text-muted">
                /{health.categoryHealth.length}
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-cream px-4 py-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              Needs a check
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-amber-700">
              {health.categoryHealth.filter((row) => row.staleCount > 0).length}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 rounded-3xl border border-line bg-cream p-4 sm:grid-cols-3 sm:p-5">
        {[
          {
            icon: Eye,
            title: "1. Look",
            body: "Walk the aisle and confirm what's physically there.",
          },
          {
            icon: ListChecks,
            title: "2. Flag exceptions",
            body: "Tap in, low, or out only where something changed.",
          },
          {
            icon: Camera,
            title: "3. Snap once",
            body: "One shelf photo per aisle is enough evidence.",
          },
        ].map((step) => (
          <div key={step.title} className="flex items-start gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-lime/50 text-forest">
              <step.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold">{step.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between text-[11px] text-muted">
        <span>
          {latestWalk
            ? `Latest walk: ${latestWalk.categoryName}, ${timeAgo(latestWalk.checkedAt)}`
            : "No walks logged yet"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5" /> Stale aisles first
        </span>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {sorted.map((row) => {
          const tint = tintFor(row.category.tint);
          const needsCheck = row.staleCount > 0;
          return (
            <Link
              key={row.category.id}
              href={`/staff/walk/${row.category.slug}`}
              className="group flex gap-4 rounded-3xl border border-line bg-cream p-4 transition-all hover:-translate-y-0.5 hover:shadow-soft"
            >
              {row.lastWalk?.photoUrl ? (
                <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={row.lastWalk.photoUrl}
                    alt={`${row.category.name} shelf`}
                    loading="lazy"
                    decoding="async"
                    width={192}
                    height={192}
                    className="h-full w-full object-cover"
                  />
                  {row.lastWalk.photoStatus !== "verified" ? (
                    <span className="absolute inset-x-0 bottom-0 bg-ink/70 px-1.5 py-1 text-center text-[8px] font-bold uppercase tracking-wide text-lime">
                      {row.lastWalk.photoStatus === "rejected"
                        ? "Rejected"
                        : "In review"}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span
                  className={`grid h-24 w-24 shrink-0 place-items-center rounded-2xl text-4xl ${tint.tile}`}
                >
                  {row.category.emoji}
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {row.category.itemCount} items
                    </p>
                    <h2 className="text-lg font-semibold leading-tight">
                      {row.category.name}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                      needsCheck
                        ? "bg-amber-50 text-amber-700 ring-amber-200"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    }`}
                  >
                    {needsCheck ? "Needs check" : "Current"}
                  </span>
                </div>

                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                  {needsCheck ? (
                    <Clock3 className="h-3 w-3" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  )}
                  {timeAgo(row.lastWalk?.checkedAt)} ·{" "}
                  {row.lastWalk?.checkedBy ?? "never checked"}
                </p>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className={`h-full rounded-full ${
                      needsCheck ? "bg-amber-400" : "bg-leaf"
                    }`}
                    style={{
                      width: `${
                        row.category.itemCount > 0
                          ? Math.round(
                              (row.inCount / row.category.itemCount) * 100,
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="text-muted">
                    {row.inCount} in · {row.lowCount} low · {row.outCount} out
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-forest group-hover:underline">
                    Start walk <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
