"use client";

import { Printer } from "lucide-react";

export function PrintLabelsButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-leaf"
    >
      <Printer className="h-4 w-4" /> Print labels
    </button>
  );
}
