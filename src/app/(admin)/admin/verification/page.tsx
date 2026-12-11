import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ImageIcon,
  MapPin,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import {
  AdminStat,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { getLatestWalks, getStoreHealth } from "@/db/queries";
import { adminPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verification" };

export default async function AdminVerificationPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const [health, walks] = await Promise.all([
    getStoreHealth(session.storeId),
    getLatestWalks(session.storeId),
  ]);

  const freshCategories = health.categoryHealth.filter(
    (row) => row.category.isFresh,
  );
  const coverage =
    health.total > 0
      ? Math.round(((health.total - health.staleCount) / health.total) * 100)
      : 0;
  const freshWalked = freshCategories.filter((row) => row.lastWalk).length;

  return (
    <div>
      <PageHeader
        eyebrow="Freshness verification"
        title="Proof, not promises."
        description="Each shelf walk captures who checked, when, and a photo. Shoppers see the last verified timestamp on every product. Aisles outside their freshness window surface here first."
        actions={
          <Link
            href="/staff/walk"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
          >
            <ClipboardCheck className="h-4 w-4" /> Start a shelf walk
          </Link>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Freshness coverage"
          value={`${coverage}%`}
          hint={`${health.staleCount} items past window`}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone={coverage >= 85 ? "emerald" : "amber"}
        />
        <AdminStat
          label="Fresh aisles walked"
          value={`${freshWalked}/${freshCategories.length}`}
          hint="At least once"
          icon={<MapPin className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStat
          label="Stale items"
          value={String(health.staleCount)}
          hint="Outside the TTL"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone={health.staleCount > 0 ? "rose" : "emerald"}
        />
        <AdminStat
          label="Verified staff"
          value={String(new Set(walks.map((walk) => walk.checkedBy)).size)}
          hint="On the latest walks"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="forest"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <SectionCard
          title="Aisle confidence"
          description="Stale counts reflect products whose category TTL has expired."
        >
          <ul className="divide-y divide-line/60">
            {health.categoryHealth.map((row) => {
              const total =
                row.inCount + row.lowCount + row.outCount + row.staleCount;
              const tone =
                row.staleCount > 0
                  ? "rose"
                  : row.outCount > 0
                    ? "amber"
                    : "emerald";
              return (
                <li key={row.category.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper text-xl">
                      {row.category.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">
                          {row.category.name}
                        </p>
                        <StatusPill tone={tone}>
                          {row.staleCount > 0
                            ? `${row.staleCount} stale`
                            : "Within window"}
                        </StatusPill>
                        {row.category.isFresh ? (
                          <StatusPill tone="sky">
                            {row.category.ttlHours}h TTL
                          </StatusPill>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {row.inCount} in · {row.lowCount} few left ·{" "}
                        {row.outCount} out · {total} SKUs
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted">
                        <Clock3 className="h-3 w-3" />
                        {row.lastWalk
                          ? `Last walk ${timeAgo(row.lastWalk.checkedAt)} by ${row.lastWalk.checkedBy}`
                          : "Never walked"}
                      </p>
                    </div>
                    <Link
                      href={`/staff/walk/${row.category.slug}`}
                      className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[10px] font-semibold text-forest hover:border-forest/30"
                    >
                      Walk
                    </Link>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper">
                    <div
                      className={`h-full rounded-full ${
                        row.staleCount > 0
                          ? "bg-rose-400"
                          : row.outCount > 0
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                      }`}
                      style={{
                        width: `${total > 0 ? Math.round(((total - row.staleCount) / total) * 100) : 100}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>

        <SectionCard
          title="Walk evidence"
          description="Latest photo proof from each aisle."
        >
          {walks.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-muted">
              No shelf walks yet. Start one from the staff workspace.
            </p>
          ) : (
            <ul className="divide-y divide-line/60">
              {walks.map((walk) => (
                <li key={walk.id} className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                      {walk.categoryEmoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">
                        {walk.categoryName}
                      </p>
                      <p className="text-[10px] text-muted">
                        {walk.checkedBy} · {timeAgo(walk.checkedAt)}
                      </p>
                    </div>
                    <StatusPill
                      tone={
                        walk.categoryIsFresh &&
                        Date.now() - walk.checkedAt.getTime() >
                          walk.categoryTtlHours * 3_600_000
                          ? "rose"
                          : "emerald"
                      }
                    >
                      {walk.categoryIsFresh &&
                      Date.now() - walk.checkedAt.getTime() >
                        walk.categoryTtlHours * 3_600_000
                        ? "Stale"
                        : "Verified"}
                    </StatusPill>
                  </div>
                  {walk.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={walk.photoUrl}
                      alt={`Shelf evidence for ${walk.categoryName}`}
                      className="mt-2 h-24 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-paper/60 px-2.5 py-2 text-[10px] text-muted">
                      <ImageIcon className="h-3 w-3" /> No photo attached.
                    </p>
                  )}
                  {walk.note ? (
                    <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-muted">
                      {walk.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line/70 px-5 py-3">
            <Link
              href="/admin/audit-log?kind=verification"
              className="flex items-center justify-between text-[11px] font-semibold text-forest hover:underline"
            >
              Full verification history
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
