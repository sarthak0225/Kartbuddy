"use client";

import { useActionState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
} from "lucide-react";
import {
  createBranchAction,
  createOrganizationAction,
} from "@/app/(super-admin)/super-admin/actions";
import { emptySuperActionState } from "@/lib/action-state";
import { planCatalog } from "@/lib/plans";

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

export function OrganizationCreateForm() {
  const [state, action, pending] = useActionState(
    createOrganizationAction,
    emptySuperActionState,
  );

  return (
    <form action={action} className="space-y-3 px-5 py-4">
      <Feedback error={state.error} success={state.success} />
      <div>
        <label className={labelClass} htmlFor="name">
          Organisation name
        </label>
        <input
          id="name"
          name="name"
          required
          minLength={2}
          maxLength={90}
          placeholder="e.g. Green Basket Retail"
          className={inputClass}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="contactName">
            Billing contact
          </label>
          <input
            id="contactName"
            name="contactName"
            maxLength={90}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="contactPhone">
            Phone
          </label>
          <input
            id="contactPhone"
            name="contactPhone"
            maxLength={24}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="contactEmail">
          Email
        </label>
        <input
          id="contactEmail"
          name="contactEmail"
          type="email"
          className={inputClass}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="plan">
            Plan
          </label>
          <select
            id="plan"
            name="plan"
            defaultValue="pilot"
            className={inputClass}
          >
            {planCatalog.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} · {plan.price}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="seatsLimit">
            Seat limit
          </label>
          <input
            id="seatsLimit"
            name="seatsLimit"
            type="number"
            min="1"
            max="500"
            defaultValue={10}
            required
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="notes">
          Internal notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={500}
          placeholder="Pilot scope, billing terms, contacts…"
          className={inputClass}
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-leaf disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        {pending ? "Onboarding…" : "Create organization"}
      </button>
      <p className="text-[10px] leading-relaxed text-muted">
        Starts on trial. Add the first branch from the organisation page, then
        invite staff through the store admin console.
      </p>
    </form>
  );
}

export function BranchCreateForm({ orgId }: { orgId: string }) {
  const [state, action, pending] = useActionState(
    createBranchAction,
    emptySuperActionState,
  );

  return (
    <form action={action} className="space-y-3 px-5 py-4">
      <Feedback error={state.error} success={state.success} />
      <input type="hidden" name="orgId" value={orgId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="branch-name">
            Branch name
          </label>
          <input
            id="branch-name"
            name="name"
            required
            minLength={2}
            maxLength={90}
            placeholder="e.g. FreshMart Indiranagar"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="branch-address">
            Street address
          </label>
          <input
            id="branch-address"
            name="addressLine"
            required
            minLength={4}
            maxLength={140}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-locality">
            Locality
          </label>
          <input
            id="branch-locality"
            name="locality"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-city">
            City
          </label>
          <input
            id="branch-city"
            name="city"
            required
            defaultValue="Bengaluru"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-pincode">
            Pincode
          </label>
          <input
            id="branch-pincode"
            name="pincode"
            required
            inputMode="numeric"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-phone">
            Phone
          </label>
          <input
            id="branch-phone"
            name="phone"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-opens">
            Opens at
          </label>
          <input
            id="branch-opens"
            name="opensAt"
            type="time"
            defaultValue="08:00"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-closes">
            Closes at
          </label>
          <input
            id="branch-closes"
            name="closesAt"
            type="time"
            defaultValue="22:00"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="branch-capacity">
            Pickup orders / slot
          </label>
          <input
            id="branch-capacity"
            name="pickupSlotCapacity"
            type="number"
            min="1"
            max="100"
            defaultValue={6}
            required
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
          <Building2 className="h-4 w-4" />
        )}
        {pending ? "Creating branch…" : "Create branch"}
      </button>
    </form>
  );
}
