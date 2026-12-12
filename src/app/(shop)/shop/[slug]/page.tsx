import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { PurchasePanel } from "@/components/purchase-panel";
import { SectionHeading } from "@/components/section-heading";
import { StockBadge } from "@/components/stock-badge";
import { getProduct, getStore } from "@/db/queries";
import { toCartItem } from "@/lib/cart";
import { customerPhotoUrl } from "@/lib/photo";
import { getStockView, stockToneStyles, tintFor } from "@/lib/stock";
import {
  formatDate,
  formatINR,
  formatTime,
  friendlyWhen,
  timeAgo,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStore();
  if (!store) return { title: "Product" };
  const data = await getProduct(store.id, slug);
  if (!data) return { title: "Product not found" };
  return { title: data.item.name, description: data.item.description };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStore();
  if (!store) notFound();

  const data = await getProduct(store.id, slug);
  if (!data) notFound();

  const { item, batch, walk, related } = data;
  const view = getStockView(item, {
    isFresh: item.categoryIsFresh,
    ttlHours: item.categoryTtlHours,
  });
  const tone = stockToneStyles[view.tone];
  const tint = tintFor(item.categoryTint);
  const isOut = view.tone === "out";
  const discount =
    item.mrpPaise && item.mrpPaise > item.pricePaise
      ? Math.round((1 - item.pricePaise / item.mrpPaise) * 100)
      : null;

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <Link href="/shop" className="transition-colors hover:text-forest">
            Shop
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link
            href={`/shop?category=${item.categorySlug}`}
            className="transition-colors hover:text-forest"
          >
            {item.categoryName}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-medium text-ink">{item.name}</span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:py-10">
        <div>
          <div
            className={`relative aspect-square overflow-hidden rounded-4xl border border-line ${tint.tile}`}
          >
            <div className="absolute inset-0 paper-dots opacity-40" />
            <div className="absolute left-4 top-4 z-10">
              <StockBadge
                item={item}
                isFresh={item.categoryIsFresh}
                ttlHours={item.categoryTtlHours}
                size="md"
              />
            </div>
            {discount ? (
              <span className="absolute right-4 top-4 z-10 rounded-full bg-forest px-3 py-1.5 text-[11px] font-bold text-lime">
                {discount}% off MRP
              </span>
            ) : null}
            <div className="relative flex h-full items-center justify-center">
              <span className="text-[8rem] drop-shadow-sm sm:text-[10rem]">
                {item.emoji}
              </span>
            </div>
            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 rounded-2xl border border-white/70 bg-cream/90 px-3.5 py-2.5 backdrop-blur">
              <span className="flex items-center gap-2 text-xs font-semibold text-forest">
                <MapPin className="h-3.5 w-3.5" />
                Aisle {item.aisle} · Shelf {item.shelf}
              </span>
              <span className="text-[10px] text-muted">{store.name}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-line bg-cream px-3 py-3 text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                Category
              </p>
              <p className="mt-1 truncate text-xs font-semibold">
                {item.categoryEmoji} {item.categoryName}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-cream px-3 py-3 text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                Checked
              </p>
              <p className="mt-1 text-xs font-semibold">
                {timeAgo(item.lastVerifiedAt)}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-cream px-3 py-3 text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                Window
              </p>
              <p className="mt-1 text-xs font-semibold">
                {item.categoryTtlHours}h
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${tint.chip}`}
            >
              {item.categoryEmoji} {item.categoryName}
            </span>
            {item.categoryIsFresh ? (
              <span className="rounded-full bg-lime/60 px-3 py-1 text-[11px] font-semibold text-forest">
                Fresh counter
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
            {item.name}
          </h1>
          <p className="mt-2 text-sm font-medium text-muted">{item.unitLabel}</p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
            {item.description}
          </p>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <span className="font-display text-3xl font-semibold">
              {formatINR(item.pricePaise)}
            </span>
            {item.mrpPaise ? (
              <span className="pb-1 text-sm text-muted line-through">
                {formatINR(item.mrpPaise)}
              </span>
            ) : null}
            <span className="pb-1 text-[11px] text-muted">
              incl. GST · per {item.unitLabel}
            </span>
          </div>

          <div
            className={`mt-5 rounded-3xl border p-4 ${tone.panel}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={`flex items-center gap-2 text-base font-semibold ${tone.text}`}
                >
                  <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                  {view.label}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {view.detail}
                  {item.lastVerifiedBy
                    ? ` · checked by ${item.lastVerifiedBy}`
                    : ""}
                </p>
              </div>
              <ShieldCheck className={`h-5 w-5 shrink-0 ${tone.text}`} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-black/5 pt-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3 w-3" /> Aisle {item.aisle}, shelf {item.shelf}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3 w-3" /> {view.detail}
              </span>
            </div>
          </div>

          {view.tone === "stale" ? (
            <p className="mt-3 rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-600">
              This shelf check is older than the {item.categoryTtlHours}-hour
              window for {item.categoryName.toLowerCase()}. You can still order
              for pickup — the store will confirm availability before you pay.
            </p>
          ) : null}

          <div className="mt-4">
            <PurchasePanel
              item={toCartItem(item)}
              disabled={isOut}
              disabledLabel="Out of stock"
            />
          </div>

          {isOut ? (
            <p className="mt-3 text-center text-xs text-muted">
              Confirmed out of stock.{" "}
              <a
                href={`tel:${store.phone.replace(/\s/g, "")}`}
                className="font-semibold text-forest hover:underline"
              >
                Call the store
              </a>{" "}
              to ask about the next delivery.
            </p>
          ) : null}

          <ul className="mt-6 space-y-3">
            {[
              {
                icon: Camera,
                title: "A person checked, not a prediction",
                body: `${walk?.checkedBy ?? item.lastVerifiedBy ?? "Store staff"} walked this aisle ${timeAgo(
                  walk?.checkedAt ?? item.lastVerifiedAt,
                )}.`,
              },
              {
                icon: Clock3,
                title: "Old checks retire automatically",
                body: `Each category has a ${item.categoryTtlHours}-hour confidence window. After that, we say “check first.”`,
              },
              {
                icon: CheckCircle2,
                title: "Recourse at the counter",
                body: "If the item isn't what you expected at pickup, the store replaces it or removes it from the bill.",
              },
            ].map((row) => (
              <li key={row.title} className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-lime/50 text-forest">
                  <row.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold">{row.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {row.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf">
                  The freshness file
                </p>
                <h2 className="mt-1 text-2xl font-semibold">
                  What we know about this item
                </h2>
              </div>
              <Camera className="h-5 w-5 text-muted" />
            </div>

            <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Shelf check
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {friendlyWhen(walk?.checkedAt ?? item.lastVerifiedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Verified by
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {walk?.checkedBy ?? item.lastVerifiedBy ?? "Store team"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Batch arrived
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {batch
                    ? `${formatDate(batch.receivedAt)}, ${formatTime(batch.receivedAt)}`
                    : "Packaged stock"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Best before
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {batch?.expiryAt
                    ? formatDate(batch.expiryAt)
                    : "Printed on pack"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Condition
                </dt>
                <dd className="mt-1 text-sm font-medium capitalize">
                  {batch?.condition ?? "Sealed"}
                  {batch?.ripeness ? ` · ${batch.ripeness}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                  Confidence window
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {item.categoryTtlHours} hours
                </dd>
              </div>
            </dl>

            {walk?.note ? (
              <p className="mt-5 rounded-2xl bg-paper/80 px-4 py-3 text-xs leading-relaxed text-muted">
                <span className="font-semibold text-ink">Staff note:</span>{" "}
                {walk.note}
              </p>
            ) : null}

            {walk && customerPhotoUrl(walk) ? (
              <figure className="mt-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={customerPhotoUrl(walk) ?? undefined}
                  alt={`Reviewed shelf photo for ${item.categoryName}`}
                  loading="lazy"
                  decoding="async"
                  width={720}
                  height={405}
                  className="h-44 w-full rounded-2xl object-cover"
                />
                <figcaption className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted">
                  <ShieldCheck className="h-3 w-3 text-leaf" /> Live shelf photo,
                  reviewed by store staff.
                </figcaption>
              </figure>
            ) : null}
          </div>

          <div className="rounded-3xl bg-forest p-6 text-cream">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
              Before you pay
            </p>
            <h2 className="mt-2 text-2xl font-semibold leading-tight">
              If it isn&apos;t right, don&apos;t take it.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cream/70">
              Pickup orders are checked at the counter. The store would rather
              fix a problem than lose your trust over one tomato.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-cream/80">
              {[
                "See the item before you pay.",
                "Ask for a replacement or remove it from the bill.",
                "Pay at the counter — no online payment in the pilot.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-cream/10 pt-4 text-xs text-cream/50">
              Pickup window · 2 hours from order confirmation
            </p>
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <SectionHeading
            eyebrow="Same aisle"
            title={`More from ${item.categoryName}`}
            action={{
              href: `/shop?category=${item.categorySlug}`,
              label: "See the aisle",
            }}
          />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((row) => (
              <ProductCard key={row.storeProductId} item={row} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
