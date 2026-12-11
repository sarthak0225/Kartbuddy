import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ListChecks,
  PackageCheck,
  ShoppingBasket,
  XCircle,
} from "lucide-react";
import { OrderStatusChip } from "@/components/order-status-chip";
import {
  getOrders,
  getStore,
  getStoreChampion,
  getStoreHealth,
} from "@/db/queries";
import { tintFor } from "@/lib/stock";
import {
  formatINR,
  storeOpenStatus,
  timeAgo,
} from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

const liveStatuses = ["placed", "accepted", "picking", "packed", "ready"];

export default async function StaffDashboardPage() {
  const store = await getStore();
  if (!store) return <MissingStore />;

  const [champion, health, orders] = await Promise.all([
    getStoreChampion(store.id),
    getStoreHealth(store.id),
    getOrders(store.id),
  ]);

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = champion?.name.split(" ")[0] ?? "team";
  const status = storeOpenStatus(store.opensAt, store.closesAt);
  const liveOrders = orders.filter((order) =>
    liveStatuses.includes(order.status),
  );
  const readyOrders = orders.filter((order) => order.status === "ready");

  const staleCategories = health.categoryHealth.filter(
    (row) => row.staleCount > 0,
  );
  const oldestStale = [...staleCategories].sort(
    (a, b) =>
      (a.lastWalk?.checkedAt.getTime() ?? 0) -
      (b.lastWalk?.checkedAt.getTime() ?? 0),
  )[0];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
            Staff dashboard · {store.name}
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            {greeting}, {firstName}.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {now.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}{" "}
            ·{" "}
            <span
              className={
                status.open ? "font-medium text-emerald-700" : "text-muted"
              }
            >
              {status.label}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/staff/walk"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-leaf"
          >
            <ClipboardList className="h-4 w-4" /> Start a shelf walk
          </Link>
          <Link
            href="/staff/orders"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:border-forest/30"
          >
            <ShoppingBasket className="h-4 w-4" /> Order queue
            <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-bold text-forest">
              {liveOrders.length}
            </span>
          </Link>
        </div>
      </div>

      {health.staleCount > 0 && oldestStale ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {health.staleCount} items are past their freshness window
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800/75">
                Oldest: {oldestStale.category.name}, last checked{" "}
                {timeAgo(oldestStale.lastWalk?.checkedAt)}. Shoppers now see
                “Check stock” for this aisle.
              </p>
            </div>
          </div>
          <Link
            href={`/staff/walk/${oldestStale.category.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-amber-50 transition-colors hover:bg-amber-800"
          >
            Walk {oldestStale.category.emoji} {oldestStale.category.name}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <p className="text-sm font-medium text-emerald-900">
            Every aisle is inside its freshness window. The storefront is
            showing current timestamps.
          </p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="In stock"
          value={health.inCount}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="emerald"
          hint="Shelf confirmed"
        />
        <StatCard
          label="Few left"
          value={health.lowCount}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="amber"
          hint="Shoppers see a warning"
        />
        <StatCard
          label="Out of stock"
          value={health.outCount}
          icon={<XCircle className="h-4 w-4" />}
          tone="rose"
          hint="Hidden from add-to-basket"
        />
        <StatCard
          label="Need a check"
          value={health.staleCount}
          icon={<Clock3 className="h-4 w-4" />}
          tone="stone"
          hint="Past the check window"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="overflow-hidden rounded-3xl border border-line bg-cream">
          <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Live pickup queue</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                {liveOrders.length > 0
                  ? `${liveOrders.length} orders in progress · ${readyOrders.length} waiting at the counter`
                  : "No live orders right now"}
              </p>
            </div>
            <Link
              href="/staff/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              Open queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {liveOrders.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <PackageCheck className="mx-auto h-8 w-8 text-muted/50" />
              <p className="mt-3 text-sm font-medium">Queue is clear.</p>
              <p className="mt-1 text-xs text-muted">
                New pickup orders will appear here the moment they&apos;re
                placed.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line/70">
              {liveOrders.slice(0, 4).map((order) => (
                <li key={order.id}>
                  <Link
                    href="/staff/orders"
                    className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper/50"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime/50 text-sm font-bold text-forest">
                      {order.customerName.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[13px] font-semibold">
                          {order.customerName}
                        </p>
                        <span className="font-mono text-[10px] text-muted">
                          {order.publicId}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {order.pickupSlot ?? "Pickup"} · {order.itemCount} lines
                        · {formatINR(order.totalPaise)} ·{" "}
                        {timeAgo(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusChip status={order.status} />
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-line bg-cream p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Today&apos;s focus</h2>
            <ListChecks className="h-4 w-4 text-muted" />
          </div>
          <div className="mt-4 space-y-2">
            <TaskRow
              href="/staff/walk"
              icon={<Clock3 className="h-4 w-4" />}
              title={
                staleCategories.length > 0
                  ? `Refresh ${staleCategories.length} stale ${
                      staleCategories.length === 1 ? "aisle" : "aisles"
                    }`
                  : "All aisles are current"
              }
              hint={
                staleCategories.length > 0
                  ? "Shoppers lose confidence when checks age out"
                  : "No freshness checks due right now"
              }
              tone={staleCategories.length > 0 ? "amber" : "emerald"}
            />
            <TaskRow
              href="/staff/orders"
              icon={<ShoppingBasket className="h-4 w-4" />}
              title={
                liveOrders.length > 0
                  ? `Pack ${liveOrders.length} live ${
                      liveOrders.length === 1 ? "order" : "orders"
                    }`
                  : "No orders to pack"
              }
              hint={
                readyOrders.length > 0
                  ? `${readyOrders.length} ready at the counter`
                  : "Keep the queue moving"
              }
              tone={liveOrders.length > 0 ? "sky" : "stone"}
            />
            <TaskRow
              href="/staff/walk"
              icon={<AlertTriangle className="h-4 w-4" />}
              title={
                health.lowCount > 0
                  ? `Review ${health.lowCount} low-stock ${
                      health.lowCount === 1 ? "item" : "items"
                    }`
                  : "No low-stock flags"
              }
              hint="Customers see “Few left” on these"
              tone={health.lowCount > 0 ? "rose" : "stone"}
            />
          </div>

          <div className="mt-4 rounded-2xl bg-paper/70 p-3.5 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Reminder:</span> a shelf
            walk updates the timestamp on every item in that aisle. Use it only
            after you&apos;ve actually looked.
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
              Aisle verification
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              How fresh is the data?
            </h2>
          </div>
          <Link
            href="/staff/walk"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
          >
            All shelf walks <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {health.categoryHealth.map((row) => {
            const tint = tintFor(row.category.tint);
            const needsCheck = row.staleCount > 0;
            return (
              <Link
                key={row.category.id}
                href={`/staff/walk/${row.category.slug}`}
                className="group rounded-3xl border border-line bg-cream p-4 transition-all hover:-translate-y-0.5 hover:shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-2xl text-xl ${tint.tile}`}
                  >
                    {row.category.emoji}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                      needsCheck
                        ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
                        : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                    }`}
                  >
                    {needsCheck ? "Needs check" : "Verified"}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold">{row.category.name}</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {row.category.itemCount} items · {row.inCount} in stock
                </p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-leaf"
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
                <p className="mt-2 flex items-center justify-between text-[10px] text-muted">
                  <span>{timeAgo(row.lastWalk?.checkedAt)}</span>
                  <span className="font-semibold text-forest opacity-0 transition-opacity group-hover:opacity-100">
                    Open →
                  </span>
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
  hint,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "emerald" | "amber" | "rose" | "stone";
  hint: string;
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    stone: "bg-stone-100 text-stone-600",
  };

  return (
    <div className="rounded-3xl border border-line bg-cream p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}
        >
          {icon}
        </span>
        <span className="text-[10px] text-muted">{hint}</span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold">{value}</p>
      <p className="mt-0.5 text-xs font-medium text-muted">{label}</p>
    </div>
  );
}

function TaskRow({
  href,
  icon,
  title,
  hint,
  tone,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  hint: string;
  tone: "amber" | "emerald" | "sky" | "rose" | "stone";
}) {
  const tones = {
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    sky: "bg-sky-50 text-sky-700",
    rose: "bg-rose-50 text-rose-700",
    stone: "bg-stone-100 text-stone-600",
  };

  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-transparent p-2 transition-colors hover:border-line hover:bg-paper/60"
    >
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">{title}</p>
        <p className="mt-0.5 truncate text-[10px] text-muted">{hint}</p>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
    </Link>
  );
}

function MissingStore() {
  return (
    <div className="rounded-3xl border border-line bg-cream p-10 text-center">
      <h1 className="text-2xl font-semibold">No pilot store found</h1>
      <p className="mt-2 text-sm text-muted">
        Run <code className="rounded bg-paper px-1.5 py-0.5">npm run db:setup</code>{" "}
        to seed the store team and catalog.
      </p>
    </div>
  );
}
