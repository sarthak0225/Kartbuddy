import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Clock3,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Store as StoreIcon,
} from "lucide-react";
import { CategoryCard } from "@/components/category-card";
import { HeroSearch } from "@/components/hero-search";
import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { VerificationReceipt } from "@/components/verification-receipt";
import {
  getCatalog,
  getCategories,
  getFeatured,
  getLatestWalks,
  getLowStock,
  getStore,
} from "@/db/queries";
import { getStockView } from "@/lib/stock";
import {
  formatClock,
  storeOpenStatus,
  timeAgo,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const store = await getStore();

  if (!store) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-3xl font-semibold">Kartbuddy needs a store</h1>
        <p className="mt-3 text-sm text-muted">
          Run <code className="rounded bg-cream px-1.5 py-0.5">npm run db:setup</code>{" "}
          to create the pilot store and seed the demo catalog.
        </p>
      </div>
    );
  }

  const [categories, featured, lowStock, walks] = await Promise.all([
    getCategories(store.id),
    getFeatured(store.id, 4),
    getLowStock(store.id, 4),
    getLatestWalks(store.id),
  ]);

  const latestWalk = walks[0] ?? null;
  const status = storeOpenStatus(store.opensAt, store.closesAt);
  const totalItems = categories.reduce(
    (sum, category) => sum + category.itemCount,
    0,
  );
  const inStock = categories.reduce(
    (sum, category) => sum + category.inStockCount,
    0,
  );

  let receiptItems: typeof featured = [];
  if (latestWalk) {
    const categoryItems = await getCatalog(store.id, {
      category: latestWalk.categorySlug,
      limit: 20,
    });
    receiptItems = categoryItems
      .filter((item) => {
        const view = getStockView(item, {
          isFresh: item.categoryIsFresh,
          ttlHours: item.categoryTtlHours,
        });
        return view.tone === "in" || view.tone === "low";
      })
      .slice(0, 3);
    if (receiptItems.length < 3) {
      receiptItems = [...receiptItems, ...featured].slice(0, 3);
    }
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${store.name}, ${store.addressLine}, ${store.locality}, ${store.city}`,
  )}`;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line/70">
        <div className="absolute inset-0 paper-dots opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14 lg:pb-24 lg:pt-20">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-cream px-3 py-1.5 text-xs font-medium text-forest shadow-soft">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-leaf" />
              </span>
              Now live at {store.name} · {store.locality}
            </p>

            <h1 className="mt-6 text-[3.1rem] font-semibold leading-[0.95] text-ink sm:text-6xl lg:text-[4.35rem]">
              Know it&apos;s{" "}
              <span className="relative inline-block italic text-forest">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-2 h-3.5 rounded-full bg-lime/80"
                />
                <span className="relative">fresh.</span>
              </span>
              <br />
              Before you go.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              See what&apos;s actually on the shelf — checked by real staff,
              timestamped, and mapped to the aisle. Then walk in, or reserve it
              for pickup.
            </p>

            <div className="mt-7 max-w-xl">
              <HeroSearch />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Stat value={String(totalItems)} label="items tracked" />
              <div className="hidden h-9 w-px bg-line sm:block" />
              <Stat
                value={latestWalk ? timeAgo(latestWalk.checkedAt) : "—"}
                label="last shelf check"
              />
              <div className="hidden h-9 w-px bg-line sm:block" />
              <div>
                <p
                  className={`flex items-center gap-1.5 text-sm font-semibold ${
                    status.open ? "text-emerald-700" : "text-muted"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status.open ? "bg-emerald-500" : "bg-stone-400"
                    }`}
                  />
                  {status.open ? "Open now" : "Closed"}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {status.open
                    ? `Closes ${formatClock(store.closesAt)}`
                    : `Opens ${formatClock(store.opensAt)}`}
                </p>
              </div>
            </div>
          </div>

          <div className="rise lg:pl-4" style={{ animationDelay: "120ms" }}>
            {latestWalk && receiptItems.length > 0 ? (
              <VerificationReceipt
                store={store}
                walk={latestWalk}
                items={receiptItems}
              />
            ) : (
              <div className="rounded-4xl border border-line bg-cream p-8 shadow-lift">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf">
                  Verification starts here
                </p>
                <p className="mt-2 font-display text-2xl">
                  The first shelf walk is waiting.
                </p>
                <p className="mt-2 text-sm text-muted">
                  Staff checks appear here with a timestamp the moment they are
                  logged.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-b border-line/70 bg-cream/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:grid-cols-3 sm:px-6">
          {[
            {
              icon: Camera,
              title: "Staff-verified shelf checks",
              body: "A person confirms the shelf. Not a prediction model.",
            },
            {
              icon: Clock3,
              title: "Timestamps that age honestly",
              body: "Old checks turn into “check before you go,” automatically.",
            },
            {
              icon: MapPin,
              title: "Aisle-level directions",
              body: `You'll know it's at ${store.name}, aisle A1, not just “in stock.”`,
            },
          ].map((feature) => (
            <div key={feature.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lime/60 text-forest">
                <feature.icon className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <p className="text-sm font-semibold">{feature.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {feature.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <SectionHeading
          eyebrow="Shop by aisle"
          title="What's on the shelf today"
          description="Browse the same categories you'll find in-store. Stock states come from the latest staff walk, not a warehouse guess."
          action={{ href: "/shop", label: `Browse all ${totalItems} items` }}
        />
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>

      <section className="border-y border-line/70 bg-[#eee8d8]/70 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Freshly verified"
            title="In stock, and recently checked"
            description={`${inStock} items are available right now. Every one carries the time a staff member last confirmed it.`}
            action={{ href: "/shop?stock=in", label: "See all in stock" }}
          />
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {featured.map((item) => (
              <ProductCard key={item.storeProductId} item={item} />
            ))}
          </div>
        </div>
      </section>

      {lowStock.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 rounded-4xl border border-amber-200 bg-[#fbf1dc] p-6 sm:p-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Heads up
              </p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">
                A few things are running low.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                We&apos;d rather tell you now than have you find an empty shelf.
                These are still available, just in smaller numbers.
              </p>
              <Link
                href="/shop?stock=low"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
              >
                See what&apos;s low <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {lowStock.map((item) => (
                <Link
                  key={item.storeProductId}
                  href={`/shop/${item.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-amber-200/70 bg-cream/80 p-3 transition-colors hover:bg-cream"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper text-lg">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-muted">
                      {item.unitLabel} · Aisle {item.aisle}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-amber-700">
                    Few left
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section
        id="how-it-works"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6"
      >
        <SectionHeading
          eyebrow="How it works"
          title="Trust, with a timestamp."
          description="Freshness is just a claim until someone checks. Kartbuddy turns a shelf walk into something you can actually see."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Camera,
              title: "Staff walk the shelf",
              body: "Morning and evening, the store team confirms what's there, flags exceptions, and logs one photo per category. No per-item busywork.",
            },
            {
              icon: Clock3,
              title: "You see the timestamp",
              body: "In stock, few left, or check first — with the exact time it was verified and who checked it.",
            },
            {
              icon: ShieldCheck,
              title: "Pick up with recourse",
              body: "Reserve for pickup and pay at the counter. If something isn't right, the store makes it right before you leave.",
            },
          ].map((step, index) => (
            <div
              key={step.title}
              className="relative overflow-hidden rounded-3xl border border-line bg-cream p-6"
            >
              <span className="pointer-events-none absolute -right-1 -top-4 font-display text-7xl font-semibold text-forest/5">
                0{index + 1}
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest text-lime">
                <step.icon className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="relative overflow-hidden rounded-4xl bg-forest p-7 text-cream sm:p-10">
          <div className="absolute inset-0 paper-dots opacity-10" />
          <div className="relative grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-lime">
                Come see for yourself
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
                Your neighbourhood store, now legible.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-cream/70">
                {store.name} has served {store.locality} for years. Kartbuddy is
                the trust layer: the same store, with its shelves made visible
                before you leave home.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-cream/80">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-lime" />
                  {store.addressLine}, {store.locality}
                </span>
                <a
                  href={`tel:${store.phone.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-2 hover:text-lime"
                >
                  <Phone className="h-4 w-4 text-lime" />
                  {store.phone}
                </a>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-forest transition-transform hover:-translate-y-0.5"
                >
                  <Navigation className="h-4 w-4" />
                  Get directions
                </a>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-cream/10"
                >
                  <StoreIcon className="h-4 w-4" />
                  Shop the shelves
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-cream/10 bg-cream/5 p-5 backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cream/50">
                  Today at {store.name}
                </p>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    status.open
                      ? "bg-lime/15 text-lime"
                      : "bg-cream/10 text-cream/60"
                  }`}
                >
                  {status.open ? "Open" : "Closed"}
                </span>
              </div>
              <p className="mt-2 font-display text-2xl">{status.label}</p>
              <p className="mt-1 text-xs text-cream/50">
                Mon–Sun · {formatClock(store.opensAt)} to{" "}
                {formatClock(store.closesAt)}
              </p>
              <ul className="mt-5 space-y-3">
                {walks.slice(0, 4).map((walk) => (
                  <li
                    key={walk.id}
                    className="flex items-center justify-between gap-3 border-t border-cream/10 pt-3 first:border-0 first:pt-0"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-base">{walk.categoryEmoji}</span>
                      {walk.categoryName}
                    </span>
                    <span className="text-xs text-cream/55">
                      {timeAgo(walk.checkedAt)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-2xl bg-forest/60 p-3 text-[11px] leading-relaxed text-cream/60">
                Every check is logged with a name and a time. No auto-generated
                “fresh” labels.
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-xl font-semibold text-ink sm:text-2xl">
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  );
}
