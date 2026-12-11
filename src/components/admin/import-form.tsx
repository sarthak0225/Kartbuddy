"use client";

import { useActionState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Upload,
} from "lucide-react";
import { importInventoryAction } from "@/app/(admin)/admin/actions";
import { emptyActionState } from "@/lib/action-state";

export function InventoryImportForm() {
  const [state, action, pending] = useActionState(
    importInventoryAction,
    emptyActionState,
  );

  return (
    <form action={action} className="space-y-3 px-5 py-5">
      {state.error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] leading-relaxed text-rose-700"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.success}
        </p>
      ) : null}

      <label className="block cursor-pointer rounded-2xl border border-dashed border-line bg-paper/50 px-4 py-8 text-center transition-colors hover:border-forest/30">
        <Upload className="mx-auto h-5 w-5 text-leaf" />
        <span className="mt-2 block text-xs font-semibold">
          Choose an inventory CSV
        </span>
        <span className="mt-0.5 block text-[10px] text-muted">
          Max 2 MB · barcode and state are required
        </span>
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="mt-3 block w-full text-[11px] text-muted file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-forest file:px-3 file:py-2 file:text-[11px] file:font-semibold file:text-cream hover:file:bg-leaf"
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
        {pending ? "Importing…" : "Validate and import"}
      </button>
      <p className="text-[10px] leading-relaxed text-muted">
        Rows are validated one at a time. Invalid rows are skipped and reported;
        valid rows are written with an inventory event attributed to you.
      </p>
    </form>
  );
}
