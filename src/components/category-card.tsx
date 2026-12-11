import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CategoryWithCounts } from "@/db/queries";
import { tintFor } from "@/lib/stock";
import { cn } from "@/lib/utils";

export function CategoryCard({ category }: { category: CategoryWithCounts }) {
  const tint = tintFor(category.tint);

  return (
    <Link
      href={`/shop?category=${category.slug}`}
      className={cn(
        "group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-3xl border border-line p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft",
        tint.tile,
      )}
    >
      <span className="pointer-events-none absolute -bottom-5 -right-2 text-7xl opacity-20 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
        {category.emoji}
      </span>
      <div className="flex items-start justify-between">
        <span className="text-3xl">{category.emoji}</span>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-cream/60 text-forest transition-colors group-hover:bg-forest group-hover:text-cream">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
      <div className="relative">
        <h3 className="text-base font-semibold leading-tight text-ink">
          {category.name}
        </h3>
        <p className="mt-1 text-[11px] text-muted">
          {category.inStockCount} in stock · {category.itemCount} tracked
        </p>
      </div>
    </Link>
  );
}
