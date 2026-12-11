"use client";

import { useActionState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import {
  createCatalogItemAction,
  updateCatalogItemAction,
} from "@/app/(admin)/admin/actions";
import { emptyActionState } from "@/lib/action-state";
import type { CategoryWithCounts, CatalogItem } from "@/db/queries";

const inputClass =
  "w-full rounded-xl border border-line bg-paper/60 px-3 py-2 text-xs outline-none transition-colors focus:border-forest/40";
const labelClass =
  "mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted";

function Feedback({
  error,
  success,
}: {
  error: string | null;
  success: string | null;
}) {
  if (!error && !success) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px] leading-relaxed ${
        error
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {error ? (
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      )}
      {error ?? success}
    </p>
  );
}

function StateSelect({ value }: { value?: string }) {
  return (
    <select name="stockState" defaultValue={value ?? "in"} className={inputClass}>
      <option value="in">In stock</option>
      <option value="low">Few left</option>
      <option value="out">Out of stock</option>
    </select>
  );
}

export function CatalogEditForm({ item }: { item: CatalogItem }) {
  const [state, action, pending] = useActionState(
    updateCatalogItemAction,
    emptyActionState,
  );

  return (
    <form action={action} className="space-y-4 px-5 py-5">
      <input type="hidden" name="storeProductId" value={item.storeProductId} />

      <Feedback error={state.error} success={state.success} />

      <div className="flex items-start gap-3 rounded-2xl bg-paper/60 px-3.5 py-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-cream text-2xl">
          {item.emoji}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{item.name}</p>
          <p className="mt-0.5 text-[10px] text-muted">
            {item.unitLabel} · {item.categoryName} · /{item.slug}
          </p>
          <p className="mt-1 text-[10px] text-muted">
            Last verified{" "}
            {item.lastVerifiedAt
              ? new Date(item.lastVerifiedAt).toLocaleString("en-IN")
              : "never"}
            {item.lastVerifiedBy ? ` by ${item.lastVerifiedBy}` : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="priceRupees">
            Selling price (₹)
          </label>
          <input
            id="priceRupees"
            name="priceRupees"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={(item.pricePaise / 100).toFixed(2)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="mrpRupees">
            MRP (₹)
          </label>
          <input
            id="mrpRupees"
            name="mrpRupees"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              item.mrpPaise !== null ? (item.mrpPaise / 100).toFixed(2) : ""
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="stockState">
            Shelf state
          </label>
          <StateSelect value={item.stockState} />
        </div>
        <div>
          <label className={labelClass} htmlFor="qty">
            Estimated quantity
          </label>
          <input
            id="qty"
            name="qty"
            type="number"
            min="0"
            max="9999"
            required
            defaultValue={item.qtyEstimate}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="lowThreshold">
            Low-stock threshold
          </label>
          <input
            id="lowThreshold"
            name="lowThreshold"
            type="number"
            min="0"
            max="999"
            required
            defaultValue={item.lowThreshold}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="barcode">
            Barcode (8–14 digits)
          </label>
          <input
            id="barcode"
            name="barcode"
            inputMode="numeric"
            defaultValue={item.barcode ?? ""}
            placeholder="Scan or type the EAN/UPC"
            className={`${inputClass} font-mono`}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="aisle">
            Aisle
          </label>
          <input
            id="aisle"
            name="aisle"
            required
            defaultValue={item.aisle}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="shelf">
            Shelf
          </label>
          <input
            id="shelf"
            name="shelf"
            required
            defaultValue={item.shelf}
            className={inputClass}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        {pending ? "Saving…" : "Save product"}
      </button>
      <p className="text-center text-[10px] text-muted">
        Price and stock changes are written to the inventory audit log.
      </p>
    </form>
  );
}

export function CatalogCreateForm({
  categories,
}: {
  categories: CategoryWithCounts[];
}) {
  const [state, action, pending] = useActionState(
    createCatalogItemAction,
    emptyActionState,
  );

  return (
    <form action={action} className="space-y-4 px-5 py-5">
      <Feedback error={state.error} success={state.success} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="name">
            Product name
          </label>
          <input
            id="name"
            name="name"
            required
            minLength={2}
            maxLength={80}
            placeholder="e.g. Amul Taaza Toned Milk"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="unitLabel">
            Pack size / unit
          </label>
          <input
            id="unitLabel"
            name="unitLabel"
            required
            placeholder="500 ml"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="categoryId">
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={categories[0]?.id ?? ""}
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.emoji} {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="emoji">
            Shelf emoji
          </label>
          <input
            id="emoji"
            name="emoji"
            defaultValue="🛒"
            maxLength={8}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="priceRupees">
            Selling price (₹)
          </label>
          <input
            id="priceRupees"
            name="priceRupees"
            type="number"
            step="0.01"
            min="0"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="mrpRupees">
            MRP (₹)
          </label>
          <input
            id="mrpRupees"
            name="mrpRupees"
            type="number"
            step="0.01"
            min="0"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="stockState">
            Shelf state
          </label>
          <StateSelect />
        </div>
        <div>
          <label className={labelClass} htmlFor="qty">
            Estimated quantity
          </label>
          <input
            id="qty"
            name="qty"
            type="number"
            min="0"
            max="9999"
            required
            defaultValue={12}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="lowThreshold">
            Low-stock threshold
          </label>
          <input
            id="lowThreshold"
            name="lowThreshold"
            type="number"
            min="0"
            max="999"
            required
            defaultValue={3}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="barcode">
            Barcode (8–14 digits)
          </label>
          <input
            id="barcode"
            name="barcode"
            inputMode="numeric"
            placeholder="890…"
            className={`${inputClass} font-mono`}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="aisle">
            Aisle
          </label>
          <input
            id="aisle"
            name="aisle"
            required
            defaultValue="A1"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="shelf">
            Shelf
          </label>
          <input
            id="shelf"
            name="shelf"
            required
            defaultValue="1"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="description">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            maxLength={300}
            placeholder="Short shelf note shown on the product page."
            className={inputClass}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        {pending ? "Adding…" : "Add to catalogue"}
      </button>
    </form>
  );
}
