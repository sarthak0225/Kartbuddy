"use server";

import { and, eq, isNotNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  authAccounts,
  categories,
  freshnessWalks,
  inventoryEvents,
  orderEvents,
  orders,
  products,
  staff,
  stockAuditItems,
  stockAudits,
  storeProducts,
  stores,
  supportRequests,
  type AuthRole,
  type StockState,
} from "@/db/schema";
import { adminPortalRoles, staffPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { nextOrderStatus } from "@/lib/order-status";
import type { ActionState } from "@/lib/action-state";

const stockStates: StockState[] = ["in", "low", "out"];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

const catalogSchema = z.object({
  storeProductId: z.string().min(1),
  priceRupees: z.coerce.number().min(0).max(100_000),
  mrpRupees: z
    .union([z.literal(""), z.coerce.number().min(0).max(100_000)])
    .optional(),
  stockState: z.enum(["in", "low", "out"]),
  qty: z.coerce.number().int().min(0).max(9999),
  lowThreshold: z.coerce.number().int().min(0).max(999),
  aisle: z.string().trim().min(1).max(12),
  shelf: z.string().trim().min(1).max(12),
  barcode: z
    .union([z.literal(""), z.string().regex(/^\d{8,14}$/, "Barcode must be 8–14 digits.")])
    .optional(),
});

export async function updateCatalogItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireStoreRole(adminPortalRoles);
  const parsed = catalogSchema.safeParse({
    storeProductId: formData.get("storeProductId"),
    priceRupees: formData.get("priceRupees"),
    mrpRupees: formData.get("mrpRupees"),
    stockState: formData.get("stockState"),
    qty: formData.get("qty"),
    lowThreshold: formData.get("lowThreshold"),
    aisle: formData.get("aisle"),
    shelf: formData.get("shelf"),
    barcode: formData.get("barcode"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the product fields.",
      success: null,
    };
  }

  const data = parsed.data;
  const [row] = await db
    .select({
      id: storeProducts.id,
      productId: storeProducts.productId,
      stockState: storeProducts.stockState,
      qtyEstimate: storeProducts.qtyEstimate,
      pricePaise: storeProducts.pricePaise,
    })
    .from(storeProducts)
    .where(
      and(
        eq(storeProducts.id, data.storeProductId),
        eq(storeProducts.storeId, session.storeId),
      ),
    )
    .limit(1);

  if (!row) return { error: "Product not found in this store.", success: null };

  const pricePaise = Math.round(data.priceRupees * 100);
  const mrpPaise =
    data.mrpRupees === "" || data.mrpRupees === undefined
      ? null
      : Math.round(Number(data.mrpRupees) * 100);

  if (mrpPaise !== null && mrpPaise < pricePaise) {
    return { error: "MRP cannot be below the selling price.", success: null };
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          barcode: data.barcode?.trim() ? data.barcode.trim() : null,
        })
        .where(eq(products.id, row.productId));

      await tx
        .update(storeProducts)
        .set({
          pricePaise,
          mrpPaise,
          stockState: data.stockState,
          qtyEstimate: data.qty,
          lowThreshold: data.lowThreshold,
          aisle: data.aisle.trim().toUpperCase(),
          shelf: data.shelf.trim(),
          lastVerifiedAt: new Date(),
          lastVerifiedBy: session.name,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(storeProducts.id, row.id),
            eq(storeProducts.storeId, session.storeId),
          ),
        );

      if (
        row.stockState !== data.stockState ||
        row.qtyEstimate !== data.qty ||
        row.pricePaise !== pricePaise
      ) {
        await tx.insert(inventoryEvents).values({
          storeProductId: row.id,
          oldState: row.stockState,
          newState: data.stockState,
          oldQty: row.qtyEstimate,
          newQty: data.qty,
          source: "admin",
          note: "Catalogue edit",
          actor: session.name,
        });
      }
    });
  } catch (error) {
    console.error("updateCatalogItemAction", error);
    return {
      error: "Could not save — the barcode may already belong to another SKU.",
      success: null,
    };
  }

  revalidatePath("/admin/catalog");
  revalidatePath(`/admin/catalog/${row.id}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");

  return { error: null, success: "Product saved and logged." };
}

const createCatalogSchema = z.object({
  name: z.string().trim().min(2).max(80),
  unitLabel: z.string().trim().min(1).max(30),
  categoryId: z.string().min(1),
  emoji: z.string().trim().min(1).max(8),
  description: z.string().trim().max(300).optional().default(""),
  priceRupees: z.coerce.number().min(0).max(100_000),
  mrpRupees: z
    .union([z.literal(""), z.coerce.number().min(0).max(100_000)])
    .optional(),
  stockState: z.enum(["in", "low", "out"]),
  qty: z.coerce.number().int().min(0).max(9999),
  lowThreshold: z.coerce.number().int().min(0).max(999),
  aisle: z.string().trim().min(1).max(12),
  shelf: z.string().trim().min(1).max(12),
  barcode: z
    .union([z.literal(""), z.string().regex(/^\d{8,14}$/, "Barcode must be 8–14 digits.")])
    .optional(),
});

export async function createCatalogItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireStoreRole(adminPortalRoles);
  const parsed = createCatalogSchema.safeParse({
    name: formData.get("name"),
    unitLabel: formData.get("unitLabel"),
    categoryId: formData.get("categoryId"),
    emoji: formData.get("emoji"),
    description: formData.get("description"),
    priceRupees: formData.get("priceRupees"),
    mrpRupees: formData.get("mrpRupees"),
    stockState: formData.get("stockState"),
    qty: formData.get("qty"),
    lowThreshold: formData.get("lowThreshold"),
    aisle: formData.get("aisle"),
    shelf: formData.get("shelf"),
    barcode: formData.get("barcode"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the product fields.",
      success: null,
    };
  }

  const data = parsed.data;
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, data.categoryId))
    .limit(1);
  if (!category) return { error: "Choose a valid category.", success: null };

  const pricePaise = Math.round(data.priceRupees * 100);
  const mrpPaise =
    data.mrpRupees === "" || data.mrpRupees === undefined
      ? null
      : Math.round(Number(data.mrpRupees) * 100);
  if (mrpPaise !== null && mrpPaise < pricePaise) {
    return { error: "MRP cannot be below the selling price.", success: null };
  }

  const baseSlug = slugify(data.name);
  if (!baseSlug) return { error: "Enter a usable product name.", success: null };

  let storeProductId = "";

  try {
    await db.transaction(async (tx) => {
      let slug = baseSlug;
      for (let attempt = 1; attempt <= 20; attempt += 1) {
        const [existing] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.slug, slug))
          .limit(1);
        if (!existing) break;
        slug = `${baseSlug}-${attempt + 1}`;
      }

      const [product] = await tx
        .insert(products)
        .values({
          categoryId: data.categoryId,
          name: data.name,
          slug,
          unitLabel: data.unitLabel,
          description:
            data.description ||
            `${data.name}, added to the ${session.storeName} catalogue.`,
          emoji: data.emoji || "🛒",
          barcode: data.barcode?.trim() ? data.barcode.trim() : null,
        })
        .returning();

      const [storeProduct] = await tx
        .insert(storeProducts)
        .values({
          storeId: session.storeId,
          productId: product.id,
          pricePaise,
          mrpPaise,
          stockState: data.stockState,
          qtyEstimate: data.qty,
          lowThreshold: data.lowThreshold,
          aisle: data.aisle.trim().toUpperCase(),
          shelf: data.shelf.trim(),
          lastVerifiedAt: new Date(),
          lastVerifiedBy: session.name,
          inventorySource: "manual",
        })
        .returning();

      storeProductId = storeProduct.id;

      await tx.insert(inventoryEvents).values({
        storeProductId: storeProduct.id,
        oldState: null,
        newState: data.stockState,
        oldQty: null,
        newQty: data.qty,
        source: "admin",
        note: "Product added to catalogue",
        actor: session.name,
      });
    });
  } catch (error) {
    console.error("createCatalogItemAction", error);
    return {
      error:
        "Could not add the product — the barcode or slug may already exist.",
      success: null,
    };
  }

  revalidatePath("/admin/catalog");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  redirect(`/admin/catalog/${storeProductId}?created=1`);
}

export async function archiveCatalogItemAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const storeProductId = String(formData.get("storeProductId") ?? "");
  if (!storeProductId) return;

  const [row] = await db
    .select()
    .from(storeProducts)
    .where(
      and(
        eq(storeProducts.id, storeProductId),
        eq(storeProducts.storeId, session.storeId),
      ),
    )
    .limit(1);
  if (!row) return;

  await db.transaction(async (tx) => {
    await tx
      .update(storeProducts)
      .set({ isArchived: true, updatedAt: new Date() })
      .where(
        and(
          eq(storeProducts.id, row.id),
          eq(storeProducts.storeId, session.storeId),
        ),
      );
    await tx.insert(inventoryEvents).values({
      storeProductId: row.id,
      oldState: row.stockState,
      newState: row.stockState,
      oldQty: row.qtyEstimate,
      newQty: row.qtyEstimate,
      source: "admin",
      note: "Product archived from the storefront",
      actor: session.name,
    });
  });

  revalidatePath("/admin/catalog");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  redirect("/admin/catalog?archived=1");
}

export async function cancelOrderAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const orderId = String(formData.get("orderId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 240);
  if (!orderId) return;

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.id, orderId), eq(orders.storeId, session.storeId)),
    )
    .limit(1);
  if (!order) return;
  if (order.status === "completed" || order.status === "cancelled") return;

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        status: "cancelled",
        cancelReason: reason || "Cancelled by the store",
        updatedAt: now,
      })
      .where(
        and(
          eq(orders.id, order.id),
          eq(orders.storeId, session.storeId),
        ),
      );
    await tx.insert(orderEvents).values({
      orderId: order.id,
      status: "cancelled",
      note: reason
        ? `Cancelled by admin · ${reason}`
        : "Cancelled by admin",
      actor: session.name,
      createdAt: now,
    });
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.publicId}`);
  revalidatePath("/staff/orders");
  revalidatePath(`/order/${order.publicId}`);
}

// Local alias keeps the transaction code above readable without shadowing.

export async function advanceOrderFromAdminAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const orderId = String(formData.get("orderId") ?? "");
  if (!orderId) return;

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.id, orderId), eq(orders.storeId, session.storeId)),
    )
    .limit(1);
  if (!order || order.status === "completed" || order.status === "cancelled") {
    return;
  }

  const next = nextOrderStatus[order.status];
  if (!next || next === "completed") return;

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ status: next, updatedAt: now })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({
      orderId: order.id,
      status: next,
      note: "Status advanced from admin console",
      actor: session.name,
      createdAt: now,
    });
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.publicId}`);
  revalidatePath("/staff/orders");
  revalidatePath(`/order/${order.publicId}`);
}

const quickStockSchema = z.object({
  storeProductId: z.string().min(1),
  stockState: z.enum(["in", "low", "out"]),
  qty: z.coerce.number().int().min(0).max(9999),
});

export async function quickUpdateStockAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const parsed = quickStockSchema.safeParse({
    storeProductId: formData.get("storeProductId"),
    stockState: formData.get("stockState"),
    qty: formData.get("qty"),
  });
  if (!parsed.success) return;
  const data = parsed.data;

  const [row] = await db
    .select({
      id: storeProducts.id,
      stockState: storeProducts.stockState,
      qtyEstimate: storeProducts.qtyEstimate,
      name: products.name,
    })
    .from(storeProducts)
    .innerJoin(products, eq(products.id, storeProducts.productId))
    .where(
      and(
        eq(storeProducts.id, data.storeProductId),
        eq(storeProducts.storeId, session.storeId),
        eq(storeProducts.isArchived, false),
      ),
    )
    .limit(1);

  if (!row) return;

  const now = new Date();
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(storeProducts)
      .set({
        stockState: data.stockState,
        qtyEstimate: data.qty,
        lastVerifiedAt: now,
        lastVerifiedBy: session.name,
        updatedAt: now,
      })
      .where(
        and(
          eq(storeProducts.id, row.id),
          eq(storeProducts.storeId, session.storeId),
          eq(storeProducts.qtyEstimate, row.qtyEstimate),
          eq(storeProducts.stockState, row.stockState),
        ),
      )
      .returning({ id: storeProducts.id });

    if (updated.length === 0) return;

    await tx.insert(inventoryEvents).values({
      storeProductId: row.id,
      oldState: row.stockState,
      newState: data.stockState,
      oldQty: row.qtyEstimate,
      newQty: data.qty,
      source: "admin",
      note: "Quick inventory adjustment",
      actor: session.name,
    });
  });

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/catalog");
  revalidatePath("/admin");
  revalidatePath("/shop");
}

const settingsSchema = z.object({
  phone: z.string().trim().min(6).max(24),
  addressLine: z.string().trim().min(4).max(120),
  locality: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^\d{5,8}$/, "Enter a valid pincode."),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM for opening time."),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM for closing time."),
  pickupSlotCapacity: z.coerce.number().int().min(1).max(100),
  deliveryRadiusKm: z.coerce.number().min(0).max(50),
});

export async function updateStoreSettingsAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireStoreRole(adminPortalRoles);
  const parsed = settingsSchema.safeParse({
    phone: formData.get("phone"),
    addressLine: formData.get("addressLine"),
    locality: formData.get("locality"),
    city: formData.get("city"),
    pincode: formData.get("pincode"),
    opensAt: formData.get("opensAt"),
    closesAt: formData.get("closesAt"),
    pickupSlotCapacity: formData.get("pickupSlotCapacity"),
    deliveryRadiusKm: formData.get("deliveryRadiusKm"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the store details.",
      success: null,
    };
  }

  await db
    .update(stores)
    .set({ ...parsed.data })
    .where(eq(stores.id, session.storeId));

  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  revalidatePath("/shop");
  return { error: null, success: "Store settings updated." };
}

export async function toggleStoreActiveAction(formData: FormData) {
  const session = await requireStoreRole(["owner"]);
  const value = formData.get("isActive") === "on";
  await db
    .update(stores)
    .set({ isActive: value, suspendedReason: value ? null : "Paused by owner" })
    .where(eq(stores.id, session.storeId));
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  revalidatePath("/shop");
}

export async function updateStaffRoleAction(formData: FormData) {
  const session = await requireStoreRole(["owner"]);
  const staffId = String(formData.get("staffId") ?? "");
  const role = String(formData.get("role") ?? "") as AuthRole;
  if (!staffId || !staffPortalRoles.includes(role)) return;

  const [member] = await db
    .select()
    .from(staff)
    .where(and(eq(staff.id, staffId), eq(staff.storeId, session.storeId)))
    .limit(1);
  if (!member) return;

  if (member.role === "owner" && role !== "owner") {
    const [owners] = await db
      .select({ count: sql<number>`count(*)` })
      .from(staff)
      .where(
        and(eq(staff.storeId, session.storeId), eq(staff.role, "owner")),
      );
    if (Number(owners?.count ?? 0) <= 1) return;
  }

  await db.transaction(async (tx) => {
    await tx.update(staff).set({ role }).where(eq(staff.id, staffId));
    await tx
      .update(authAccounts)
      .set({ role })
      .where(eq(authAccounts.staffId, staffId));
  });

  revalidatePath("/admin/team");
}

export async function toggleAccountActiveAction(formData: FormData) {
  const session = await requireStoreRole(["owner"]);
  const staffId = String(formData.get("staffId") ?? "");
  const value = formData.get("isActive") === "on";
  if (!staffId) return;

  const [member] = await db
    .select()
    .from(staff)
    .where(and(eq(staff.id, staffId), eq(staff.storeId, session.storeId)))
    .limit(1);
  if (!member) return;
  if (member.id === session.staffId && !value) return;

  if (member.role === "owner" && !value) {
    const [owners] = await db
      .select({ count: sql<number>`count(*)` })
      .from(staff)
      .where(
        and(
          eq(staff.storeId, session.storeId),
          eq(staff.role, "owner"),
        ),
      );
    if (Number(owners?.count ?? 0) <= 1) return;
  }

  await db
    .update(authAccounts)
    .set({ isActive: value })
    .where(
      and(
        eq(authAccounts.staffId, staffId),
        eq(authAccounts.storeId, session.storeId),
      ),
    );

  revalidatePath("/admin/team");
}

export async function createStockAuditAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const size = Math.min(
    50,
    Math.max(5, Number(formData.get("sampleSize") ?? 10) || 10),
  );
  const title =
    String(formData.get("title") ?? "").trim().slice(0, 90) ||
    `Stock accuracy audit · ${new Date().toLocaleDateString("en-IN")}`;

  const rows = await db
    .select({ id: storeProducts.id, stockState: storeProducts.stockState })
    .from(storeProducts)
    .where(
      and(
        eq(storeProducts.storeId, session.storeId),
        eq(storeProducts.isArchived, false),
      ),
    )
    .orderBy(sql`random()`)
    .limit(size);

  if (rows.length === 0) return;

  const [audit] = await db
    .insert(stockAudits)
    .values({
      storeId: session.storeId,
      title,
      status: "open",
      sampleSize: rows.length,
      checkedCount: 0,
      correctCount: 0,
      createdBy: session.name,
    })
    .returning();

  await db.insert(stockAuditItems).values(
    rows.map((row) => ({
      auditId: audit.id,
      storeProductId: row.id,
      expectedState: row.stockState,
    })),
  );

  revalidatePath("/admin/audits");
  revalidatePath(`/admin/audits/${audit.id}`);
  redirect(`/admin/audits/${audit.id}`);
}

export async function recordAuditItemAction(formData: FormData) {
  const session = await requireStoreRole(adminPortalRoles);
  const auditId = String(formData.get("auditId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  const verdict = String(formData.get("verdict") ?? "");
  const observed = String(formData.get("observedState") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  if (!auditId || !itemId || !["correct", "incorrect"].includes(verdict)) {
    return;
  }

  const [audit] = await db
    .select()
    .from(stockAudits)
    .where(
      and(
        eq(stockAudits.id, auditId),
        eq(stockAudits.storeId, session.storeId),
      ),
    )
    .limit(1);
  if (!audit || audit.status === "completed") return;

  const [item] = await db
    .select()
    .from(stockAuditItems)
    .where(
      and(
        eq(stockAuditItems.id, itemId),
        eq(stockAuditItems.auditId, audit.id),
      ),
    )
    .limit(1);
  if (!item || item.isCorrect !== null) return;

  const observedState =
    verdict === "correct"
      ? item.expectedState
      : stockStates.includes(observed as StockState)
        ? observed
        : item.expectedState;

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(stockAuditItems)
      .set({
        observedState,
        isCorrect: verdict === "correct",
        note: note || null,
        checkedBy: session.name,
        checkedAt: now,
      })
      .where(
        and(
          eq(stockAuditItems.id, item.id),
          eq(stockAuditItems.auditId, audit.id),
        ),
      );

    const [stats] = await tx
      .select({
        checked: sql<number>`count(*)`,
        correct: sql<number>`sum(case when is_correct then 1 else 0 end)`,
      })
      .from(stockAuditItems)
      .where(
        and(
          eq(stockAuditItems.auditId, audit.id),
          sql`${stockAuditItems.isCorrect} is not null`,
        ),
      );

    const checkedCount = Number(stats?.checked ?? 0);
    const correctCount = Number(stats?.correct ?? 0);

    await tx
      .update(stockAudits)
      .set({
        checkedCount,
        correctCount,
        status: checkedCount >= audit.sampleSize ? "completed" : "open",
        completedAt: checkedCount >= audit.sampleSize ? now : null,
      })
      .where(eq(stockAudits.id, audit.id));
  });

  revalidatePath(`/admin/audits/${audit.id}`);
  revalidatePath("/admin/audits");
}

export async function importInventoryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireStoreRole(adminPortalRoles);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file first.", success: null };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { error: "CSV must be under 2 MB.", success: null };
  }

  const text = await file.text();
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      error: "CSV needs a header row and at least one product row.",
      success: null,
    };
  }

  const header = lines[0].split(",").map((cell) => cell.trim().toLowerCase());
  const barcodeIndex = header.indexOf("barcode");
  const stateIndex = header.indexOf("state");
  const qtyIndex = header.indexOf("qty");
  const priceIndex = header.indexOf("price");

  if (barcodeIndex === -1 || stateIndex === -1) {
    return {
      error: "CSV header must include barcode and state columns.",
      success: null,
    };
  }

  let updated = 0;
  const errors: string[] = [];

  for (let index = 1; index < lines.length; index += 1) {
    const cells = lines[index].split(",").map((cell) => cell.trim());
    const barcode = cells[barcodeIndex] ?? "";
    const state = cells[stateIndex] ?? "";
    const rowNumber = index + 1;

    if (!/^\d{8,14}$/.test(barcode)) {
      errors.push(`Row ${rowNumber}: invalid barcode`);
      continue;
    }
    if (!stockStates.includes(state as StockState)) {
      errors.push(`Row ${rowNumber}: state must be in, low, or out`);
      continue;
    }

    const qty =
      qtyIndex >= 0 && cells[qtyIndex] !== ""
        ? Number(cells[qtyIndex])
        : state === "out"
          ? 0
          : state === "low"
            ? 2
            : 12;
    if (!Number.isInteger(qty) || qty < 0 || qty > 9999) {
      errors.push(`Row ${rowNumber}: invalid qty`);
      continue;
    }

    const priceRupees =
      priceIndex >= 0 && cells[priceIndex] !== ""
        ? Number(cells[priceIndex])
        : null;
    if (
      priceRupees !== null &&
      (!Number.isFinite(priceRupees) || priceRupees < 0)
    ) {
      errors.push(`Row ${rowNumber}: invalid price`);
      continue;
    }

    const [target] = await db
      .select({
        id: storeProducts.id,
        stockState: storeProducts.stockState,
        qtyEstimate: storeProducts.qtyEstimate,
      })
      .from(storeProducts)
      .innerJoin(products, eq(products.id, storeProducts.productId))
      .where(
        and(
          eq(storeProducts.storeId, session.storeId),
          eq(products.barcode, barcode),
        ),
      )
      .limit(1);

    if (!target) {
      errors.push(`Row ${rowNumber}: barcode not in this store`);
      continue;
    }

    await db.transaction(async (tx) => {
      await tx
        .update(storeProducts)
        .set({
          stockState: state as StockState,
          qtyEstimate: qty,
          ...(priceRupees !== null
            ? { pricePaise: Math.round(priceRupees * 100) }
            : {}),
          updatedAt: new Date(),
          lastVerifiedAt: new Date(),
          lastVerifiedBy: session.name,
        })
        .where(
          and(
            eq(storeProducts.id, target.id),
            eq(storeProducts.storeId, session.storeId),
          ),
        );

      await tx.insert(inventoryEvents).values({
        storeProductId: target.id,
        oldState: target.stockState,
        newState: state as StockState,
        oldQty: target.qtyEstimate,
        newQty: qty,
        source: "csv",
        note: "CSV inventory import",
        actor: session.name,
      });
    });
    updated += 1;
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/catalog");
  revalidatePath("/admin");
  revalidatePath("/shop");

  if (updated === 0) {
    return {
      error: errors[0] ?? "No rows could be imported.",
      success: null,
    };
  }

  return {
    error: null,
    success: `Updated ${updated} product${updated === 1 ? "" : "s"}.${
      errors.length > 0
        ? ` ${errors.length} row${errors.length === 1 ? "" : "s"} skipped: ${errors.slice(0, 3).join("; ")}`
        : ""
    }`,
  };
}

const supportSchema = z.object({
  subject: z.string().trim().min(4).max(120),
  body: z.string().trim().min(10).max(1000),
  priority: z.enum(["low", "normal", "high"]),
});

export async function createSupportRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireStoreRole(adminPortalRoles);
  const parsed = supportSchema.safeParse({
    subject: formData.get("subject"),
    body: formData.get("body"),
    priority: formData.get("priority"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the request details.",
      success: null,
    };
  }
  if (!session.orgId) {
    return { error: "This account is not linked to an organization.", success: null };
  }

  await db.insert(supportRequests).values({
    orgId: session.orgId,
    storeId: session.storeId,
    subject: parsed.data.subject,
    body: parsed.data.body,
    priority: parsed.data.priority,
    createdBy: session.name,
  });

  revalidatePath("/admin/settings");
  return {
    error: null,
    success: "Support request sent to the Kartbuddy platform team.",
  };
}

async function reviewShelfPhoto(
  formData: FormData,
  decision: "verified" | "rejected",
) {
  const session = await requireStoreRole(adminPortalRoles);
  const walkId = String(formData.get("walkId") ?? "");
  if (!walkId) return;

  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 300);

  if (decision === "rejected" && reason.length < 3) return;

  await db
    .update(freshnessWalks)
    .set({
      photoStatus: decision,
      photoVerifiedAt: new Date(),
      photoVerifiedBy: session.name,
      photoRejectionReason: decision === "rejected" ? reason : null,
    })
    .where(
      and(
        eq(freshnessWalks.id, walkId),
        eq(freshnessWalks.storeId, session.storeId),
        isNotNull(freshnessWalks.photoUrl),
      ),
    );

  revalidatePath("/admin/verification");
  revalidatePath("/staff/walk");
  revalidatePath("/staff/walk/[categorySlug]", "page");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/");
}

export async function verifyShelfPhotoAction(formData: FormData) {
  await reviewShelfPhoto(formData, "verified");
}

export async function rejectShelfPhotoAction(formData: FormData) {
  await reviewShelfPhoto(formData, "rejected");
}
