"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  categories,
  freshnessWalks,
  inventoryEvents,
  orderEvents,
  orders,
  products,
  storeProducts,
  type OrderStatus,
  type StockState,
} from "@/db/schema";
import {
  orderOpsRoles,
  stockOpsRoles,
} from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { nextOrderStatus } from "@/lib/order-status";
import { uploadShelfPhoto } from "@/lib/storage";

const stockStates: StockState[] = ["in", "low", "out"];

export async function updateStockAction(formData: FormData) {
  const session = await requireStoreRole(stockOpsRoles);
  const storeProductId = String(formData.get("storeProductId") ?? "");
  const requested = String(formData.get("state") ?? "") as StockState;
  if (!storeProductId || !stockStates.includes(requested)) return;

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

  const now = new Date();
  const qty =
    requested === "out"
      ? 0
      : requested === "low"
        ? Math.max(1, Math.min(row.lowThreshold, 3))
        : Math.max(row.qtyEstimate, 12);

  await db.transaction(async (tx) => {
    await tx
      .update(storeProducts)
      .set({
        stockState: requested,
        qtyEstimate: qty,
        lastVerifiedAt: now,
        lastVerifiedBy: session.name,
        updatedAt: now,
      })
      .where(
        and(
          eq(storeProducts.id, row.id),
          eq(storeProducts.storeId, session.storeId),
        ),
      );

    await tx.insert(inventoryEvents).values({
      storeProductId: row.id,
      oldState: row.stockState,
      newState: requested,
      oldQty: row.qtyEstimate,
      newQty: qty,
      source: "staff",
      note: "Quick shelf update",
      actor: session.name,
    });
  });

  revalidatePath("/staff");
  revalidatePath("/staff/walk/[categorySlug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
}

export async function logShelfWalkAction(formData: FormData) {
  const session = await requireStoreRole(stockOpsRoles);
  const categoryId = String(formData.get("categoryId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (!categoryId) return;

  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  if (!category) return;

  const now = new Date();

  // Live-only provenance. A walk photo is accepted only when it carries the
  // camera-capture fields written by <LiveShelfPhoto />. Without them the photo
  // is dropped and the walk is still logged without evidence.
  const captureSession = String(formData.get("photoCaptureSession") ?? "")
    .trim()
    .slice(0, 64);
  const captureMethod = String(formData.get("photoCaptureMethod") ?? "");
  const capturedInSession =
    String(formData.get("photoCapturedInSession") ?? "") === "true";
  const capturedAtRaw = String(formData.get("photoCapturedAt") ?? "");
  const capturedAt = capturedAtRaw ? new Date(capturedAtRaw) : null;
  const liveCaptureValid =
    captureMethod === "live_camera" &&
    capturedInSession &&
    captureSession.length > 0 &&
    capturedAt !== null &&
    !Number.isNaN(capturedAt.getTime()) &&
    Math.abs(now.getTime() - capturedAt.getTime()) <= 15 * 60 * 1000;

  let photoUrl: string | null = null;
  let photoStatus: "pending_verification" | null = null;
  const photo = formData.get("photo");
  if (
    photo instanceof File &&
    photo.size > 0 &&
    liveCaptureValid &&
    capturedAt
  ) {
    const uploaded = await uploadShelfPhoto(photo, {
      storeId: session.storeId,
      staffId: session.staffId ?? session.accountId,
      captureSession,
      capturedAt,
      method: "live_camera",
    });
    if (uploaded) {
      photoUrl = uploaded;
      photoStatus = "pending_verification";
    }
  }

  await db.transaction(async (tx) => {
    await tx.insert(freshnessWalks).values({
      storeId: session.storeId,
      categoryId: category.id,
      photoUrl,
      photoStatus,
      photoCapturedAt: photoUrl ? capturedAt : null,
      photoCapturedByStaffId: photoUrl ? (session.staffId ?? session.accountId) : null,
      photoCaptureSession: photoUrl ? captureSession : null,
      photoCaptureMethod: photoUrl ? "live_camera" : null,
      photoCapturedInSession: photoUrl ? true : null,
      note: note || null,
      checkedBy: session.name,
      checkedAt: now,
    });

    const categoryProducts = await tx
      .select({ id: products.id })
      .from(products)
      .where(eq(products.categoryId, category.id));

    if (categoryProducts.length > 0) {
      await tx
        .update(storeProducts)
        .set({
          lastVerifiedAt: now,
          lastVerifiedBy: session.name,
          updatedAt: now,
        })
        .where(
          and(
            eq(storeProducts.storeId, session.storeId),
            inArray(
              storeProducts.productId,
              categoryProducts.map((product) => product.id),
            ),
          ),
        );
    }
  });

  revalidatePath("/staff");
  revalidatePath("/staff/walk");
  revalidatePath("/staff/walk/[categorySlug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/verification");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
}

export async function advanceOrderAction(formData: FormData) {
  const session = await requireStoreRole(orderOpsRoles);
  const orderId = String(formData.get("orderId") ?? "");
  const action = String(formData.get("action") ?? "advance");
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

  if (action === "cancel" && !["owner", "manager"].includes(session.role)) {
    return;
  }

  const next: OrderStatus | undefined =
    action === "cancel" ? "cancelled" : nextOrderStatus[order.status];
  if (!next) return;

  // Pickup completion is only allowed through the verified scanner flow,
  // after payment has been recorded separately.
  if (next === "completed") return;

  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ status: next, updatedAt: now })
      .where(
        and(eq(orders.id, order.id), eq(orders.storeId, session.storeId)),
      );

    const notes: Record<string, string> = {
      accepted: "Order accepted by the store",
      picking: "Picking started",
      packed: "Basket packed",
      ready: "Ready at the pickup counter",
      cancelled: "Order cancelled by the store",
    };

    await tx.insert(orderEvents).values({
      orderId: order.id,
      status: next,
      note: notes[next] ?? null,
      actor: session.name,
      createdAt: now,
    });
  });

  revalidatePath("/staff");
  revalidatePath("/staff/orders");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.publicId}`);
  revalidatePath(`/order/${order.publicId}`);
}
