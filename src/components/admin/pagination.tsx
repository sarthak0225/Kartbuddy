import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  basePath,
  page,
  pages,
  params,
}: {
  basePath: string;
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;

  function hrefFor(target: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    if (target > 1) search.set("page", String(target));
    else search.delete("page");
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3 border-t border-line/70 px-4 py-3 text-xs"
    >
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      <div className="flex gap-1.5">
        {page > 1 ? (
          <Link
            href={hrefFor(page - 1)}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-3 py-1.5 font-semibold text-forest hover:border-forest/30"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-line/50 px-3 py-1.5 text-muted/40">
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </span>
        )}
        {page < pages ? (
          <Link
            href={hrefFor(page + 1)}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-3 py-1.5 font-semibold text-forest hover:border-forest/30"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-line/50 px-3 py-1.5 text-muted/40">
            Next <ChevronRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </nav>
  );
}
