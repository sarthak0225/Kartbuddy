"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  authAccounts,
  authSessions,
  orgs,
  stores,
  supportRequests,
} from "@/db/schema";
import { requireSuperAdmin, recordAuthEvent } from "@/lib/auth/session";
import {
  planIds,
  subscriptionStatuses,
  subscriptionLabels,
  type SubscriptionStatus,
} from "@/lib/plans";
import type { SuperActionState } from "@/lib/action-state";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

const orgSchema = z.object({
  name: z.string().trim().min(2).max(90),
  contactName: z.string().trim().max(90).optional().default(""),
  contactEmail: z
    .union([z.literal(""), z.string().trim().email()])
    .optional()
    .default(""),
  contactPhone: z.string().trim().max(24).optional().default(""),
  plan: z.enum(planIds as [string, ...string[]]),
  seatsLimit: z.coerce.number().int().min(1).max(500),
  notes: z.string().trim().max(500).optional().default(""),
});

export async function createOrganizationAction(
  _previous: SuperActionState,
  formData: FormData,
): Promise<SuperActionState> {
  const session = await requireSuperAdmin();
  const parsed = orgSchema.safeParse({
    name: formData.get("name"),
    contactName: formData.get("contactName"),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    plan: formData.get("plan"),
    seatsLimit: formData.get("seatsLimit"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the organisation fields.",
      success: null,
    };
  }

  const [org] = await db
    .insert(orgs)
    .values({
      name: parsed.data.name,
      plan: parsed.data.plan,
      subscriptionStatus: "trial",
      contactName: parsed.data.contactName || null,
      contactEmail: parsed.data.contactEmail || null,
      contactPhone: parsed.data.contactPhone || null,
      seatsLimit: parsed.data.seatsLimit,
      notes: parsed.data.notes || null,
    })
    .returning();

  await recordAuthEvent({
    accountId: session.accountId,
    actorName: session.name,
    event: "org_created",
    detail: `Onboarded ${org.name} on the ${org.plan} plan.`,
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/organizations");
  redirect(`/super-admin/organizations/${org.id}?created=1`);
}

const orgPlanSchema = z.object({
  orgId: z.string().min(1),
  plan: z.enum(planIds as [string, ...string[]]),
  subscriptionStatus: z.enum(subscriptionStatuses as [string, ...string[]]),
  seatsLimit: z.coerce.number().int().min(1).max(500),
});

export async function updateOrgSubscriptionAction(formData: FormData) {
  const session = await requireSuperAdmin();
  const parsed = orgPlanSchema.safeParse({
    orgId: formData.get("orgId"),
    plan: formData.get("plan"),
    subscriptionStatus: formData.get("subscriptionStatus"),
    seatsLimit: formData.get("seatsLimit"),
  });
  if (!parsed.success) return;

  const [org] = await db
    .select()
    .from(orgs)
    .where(eq(orgs.id, parsed.data.orgId))
    .limit(1);
  if (!org) return;

  await db
    .update(orgs)
    .set({
      plan: parsed.data.plan,
      subscriptionStatus: parsed.data.subscriptionStatus,
      seatsLimit: parsed.data.seatsLimit,
    })
    .where(eq(orgs.id, org.id));

  await recordAuthEvent({
    accountId: session.accountId,
    actorName: session.name,
    event: "org_subscription_updated",
    detail: `${org.name}: ${org.plan}/${org.subscriptionStatus} → ${parsed.data.plan}/${subscriptionLabels[parsed.data.subscriptionStatus as SubscriptionStatus]} · ${parsed.data.seatsLimit} seats.`,
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/organizations");
  revalidatePath(`/super-admin/organizations/${org.id}`);
  revalidatePath("/super-admin/plans");
}

const branchSchema = z.object({
  orgId: z.string().min(1),
  name: z.string().trim().min(2).max(90),
  addressLine: z.string().trim().min(4).max(140),
  locality: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^\d{5,8}$/, "Enter a valid pincode."),
  phone: z.string().trim().min(6).max(24),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM for opening time."),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM for closing time."),
  pickupSlotCapacity: z.coerce.number().int().min(1).max(100),
});

export async function createBranchAction(
  _previous: SuperActionState,
  formData: FormData,
): Promise<SuperActionState> {
  const session = await requireSuperAdmin();
  const parsed = branchSchema.safeParse({
    orgId: formData.get("orgId"),
    name: formData.get("name"),
    addressLine: formData.get("addressLine"),
    locality: formData.get("locality"),
    city: formData.get("city"),
    pincode: formData.get("pincode"),
    phone: formData.get("phone"),
    opensAt: formData.get("opensAt"),
    closesAt: formData.get("closesAt"),
    pickupSlotCapacity: formData.get("pickupSlotCapacity"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the branch fields.",
      success: null,
    };
  }

  const [org] = await db
    .select()
    .from(orgs)
    .where(eq(orgs.id, parsed.data.orgId))
    .limit(1);
  if (!org) return { error: "Organisation not found.", success: null };

  const baseSlug = slugify(`${parsed.data.name}-${parsed.data.locality}`);
  if (!baseSlug) {
    return { error: "Use a branch name with letters or numbers.", success: null };
  }

  let storeId = "";
  try {
    db.transaction((tx) => {
      let slug = baseSlug;
      for (let attempt = 1; attempt <= 20; attempt += 1) {
        const existing = tx
          .select({ id: stores.id })
          .from(stores)
          .where(eq(stores.slug, slug))
          .limit(1)
          .get();
        if (!existing) break;
        slug = `${baseSlug}-${attempt + 1}`;
      }

      const store = tx
        .insert(stores)
        .values({
          orgId: org.id,
          name: parsed.data.name,
          slug,
          addressLine: parsed.data.addressLine,
          locality: parsed.data.locality,
          city: parsed.data.city,
          pincode: parsed.data.pincode,
          phone: parsed.data.phone,
          opensAt: parsed.data.opensAt,
          closesAt: parsed.data.closesAt,
          pickupSlotCapacity: parsed.data.pickupSlotCapacity,
        })
        .returning()
        .get();
      storeId = store.id;
    });
  } catch (error) {
    console.error("createBranchAction", error);
    return {
      error: "Could not create the branch — the slug may already exist.",
      success: null,
    };
  }

  await recordAuthEvent({
    accountId: session.accountId,
    actorName: session.name,
    event: "branch_created",
    detail: `Created ${parsed.data.name}, ${parsed.data.locality} for ${org.name}.`,
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/stores");
  revalidatePath("/super-admin/organizations");
  revalidatePath(`/super-admin/organizations/${org.id}`);
  redirect(`/super-admin/organizations/${org.id}?branch=${storeId}`);
}

const storeStatusSchema = z.object({
  storeId: z.string().min(1),
  isActive: z.enum(["on", "off"]),
  reason: z
    .string()
    .trim()
    .max(240)
    .nullish()
    .transform((value) => value ?? ""),
});

export async function updateStoreStatusAction(formData: FormData) {
  const session = await requireSuperAdmin();
  const parsed = storeStatusSchema.safeParse({
    storeId: formData.get("storeId"),
    isActive: formData.get("isActive"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return;
  const active = parsed.data.isActive === "on";

  const [store] = await db
    .select()
    .from(stores)
    .where(eq(stores.id, parsed.data.storeId))
    .limit(1);
  if (!store) return;

  const reason = active
    ? null
    : parsed.data.reason || "Suspended by the Kartbuddy platform team";

  db.transaction((tx) => {
    tx.update(stores)
      .set({ isActive: active, suspendedReason: reason })
      .where(eq(stores.id, store.id))
      .run();

    if (!active) {
      const accounts = tx
        .select({ id: authAccounts.id })
        .from(authAccounts)
        .where(eq(authAccounts.storeId, store.id))
        .all();
      const ids = accounts.map((row) => row.id);
      if (ids.length > 0) {
        tx.delete(authSessions)
          .where(inArray(authSessions.accountId, ids))
          .run();
      }
    }
  });

  await recordAuthEvent({
    accountId: session.accountId,
    actorName: session.name,
    event: active ? "store_activated" : "store_suspended",
    detail: `${store.name}: ${active ? "activated" : `suspended — ${reason}`}`,
  });

  revalidatePath("/super-admin");
  revalidatePath("/super-admin/stores");
  revalidatePath("/super-admin/organizations");
  revalidatePath(`/super-admin/organizations/${store.orgId}`);
  revalidatePath("/shop");
}

const supportStatusSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(["open", "in_progress", "resolved"]),
});

export async function updateSupportStatusAction(formData: FormData) {
  const session = await requireSuperAdmin();
  const parsed = supportStatusSchema.safeParse({
    requestId: formData.get("requestId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const [request] = await db
    .select()
    .from(supportRequests)
    .where(eq(supportRequests.id, parsed.data.requestId))
    .limit(1);
  if (!request) return;

  await db
    .update(supportRequests)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(supportRequests.id, request.id));

  await recordAuthEvent({
    accountId: session.accountId,
    actorName: session.name,
    event: "support_status_updated",
    detail: `${request.subject}: ${request.status} → ${parsed.data.status}.`,
  });

  revalidatePath("/super-admin/support");
  revalidatePath("/admin/settings");
}
