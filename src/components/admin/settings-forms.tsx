"use client";

import { useActionState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Save,
  Send,
} from "lucide-react";
import {
  createSupportRequestAction,
  updateStoreSettingsAction,
} from "@/app/(admin)/admin/actions";
import { emptyActionState } from "@/lib/action-state";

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

export function StoreSettingsForm({
  store,
}: {
  store: {
    phone: string;
    addressLine: string;
    locality: string;
    city: string;
    pincode: string;
    opensAt: string;
    closesAt: string;
    pickupSlotCapacity: number;
    deliveryRadiusKm: number;
  };
}) {
  const [state, action, pending] = useActionState(
    updateStoreSettingsAction,
    emptyActionState,
  );

  return (
    <form action={action} className="space-y-3 px-5 py-5">
      <Feedback error={state.error} success={state.success} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="addressLine">
            Street address
          </label>
          <input
            id="addressLine"
            name="addressLine"
            required
            defaultValue={store.addressLine}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="locality">
            Locality
          </label>
          <input
            id="locality"
            name="locality"
            required
            defaultValue={store.locality}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="city">
            City
          </label>
          <input
            id="city"
            name="city"
            required
            defaultValue={store.city}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="pincode">
            Pincode
          </label>
          <input
            id="pincode"
            name="pincode"
            inputMode="numeric"
            required
            defaultValue={store.pincode}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="phone">
            Store phone
          </label>
          <input
            id="phone"
            name="phone"
            required
            defaultValue={store.phone}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="opensAt">
            Opens at
          </label>
          <input
            id="opensAt"
            name="opensAt"
            type="time"
            required
            defaultValue={store.opensAt}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="closesAt">
            Closes at
          </label>
          <input
            id="closesAt"
            name="closesAt"
            type="time"
            required
            defaultValue={store.closesAt}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="pickupSlotCapacity">
            Pickup orders per slot
          </label>
          <input
            id="pickupSlotCapacity"
            name="pickupSlotCapacity"
            type="number"
            min="1"
            max="100"
            required
            defaultValue={store.pickupSlotCapacity}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="deliveryRadiusKm">
            Delivery radius (km)
          </label>
          <input
            id="deliveryRadiusKm"
            name="deliveryRadiusKm"
            type="number"
            step="0.5"
            min="0"
            max="50"
            required
            defaultValue={store.deliveryRadiusKm}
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
        {pending ? "Saving…" : "Save store settings"}
      </button>
    </form>
  );
}

export function SupportRequestForm() {
  const [state, action, pending] = useActionState(
    createSupportRequestAction,
    emptyActionState,
  );

  return (
    <form action={action} className="space-y-3 px-5 py-4">
      <Feedback error={state.error} success={state.success} />
      <div>
        <label className={labelClass} htmlFor="subject">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          required
          minLength={4}
          maxLength={120}
          placeholder="What do you need help with?"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="body">
          Details
        </label>
        <textarea
          id="body"
          name="body"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          placeholder="Include order IDs or product names if relevant."
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="priority">
          Priority
        </label>
        <select
          id="priority"
          name="priority"
          defaultValue="normal"
          className={inputClass}
        >
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Send className="h-3.5 w-3.5" />
        )}
        {pending ? "Sending…" : "Send to platform support"}
      </button>
    </form>
  );
}
