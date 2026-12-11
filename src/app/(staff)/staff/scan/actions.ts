"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  categories,
  orderEvents,
  orderItems,
  orders,
  products,
  storeProducts,
  type OrderStatus,
} from "@/db/schema";
import { staffPortalRoles } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { getWalkCategory } from "@/db/queries";

export type ScanOrder = {
  id: string;
  publicId: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  pickupSlot: string | null;
  totalPaise: number;
  paymentStatus: string;
  paymentConfirmedAt: string | null;
  paymentConfirmedBy: string | null;
  pickedUpAt: string | null;
  pickedUpBy: string | null;
  cancelReason: string | null;
  items: {
    id: string;
    name: string;
    emoji: string;
    quantity: number;
    lineTotalPaise: number;
  }[];
};

export type ScanResult =
  | { ok: true; kind: "pickup"; order: ScanOrder }
  | {
      ok: true;
      kind: "aisle";
      category: {
        slug: string;
        name: string;
        emoji: string;
        itemCount: number;
      };
      href: string;
    }
  | {
      ok: true;
      kind: "product";
      product: {
        storeProductId: string;
        slug: string;
        name: string;
        emoji: string;
        unitLabel: string;
        pricePaise: number;
        stockState: string;
        qtyEstimate: number;
        aisle: string;
        shelf: string;
        categoryName: string;
      };
    }
  | { ok: false; error: string; code?: string };

async function loadOrder(
  storeId: string,
  orderId: string,
): Promise<ScanOrder | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select({
      id: orderItems.id,
      name: orderItems.name,
      emoji: orderItems.emoji,
      quantity: orderItems.quantity,
      lineTotalPaise: orderItems.lineTotalPaise,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return {
    id: order.id,
    publicId: order.publicId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    status: order.status,
    pickupSlot: order.pickupSlot,
    totalPaise: order.totalPaise,
    paymentStatus: order.paymentStatus,
    paymentConfirmedAt: order.paymentConfirmedAt?.toISOString() ?? null,
    paymentConfirmedBy: order.paymentConfirmedBy,
    pickedUpAt: order.pickedUpAt?.toISOString() ?? null,
    pickedUpBy: order.pickedUpBy,
    cancelReason: order.cancelReason,
    items,
  };
}

function normalize(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^kb-/i.test(trimmed)) return trimmed.toUpperCase();
  return trimmed;
}

export async function lookupScanAction(raw: string): Promise<ScanResult> {
  const session = await requireStoreRole(staffPortalRoles);
  const value = normalize(raw);
  if (!value) return { ok: false, error: "Enter or scan a code first." };

  if (value.startsWith("KB-PICKUP:")) {
    const publicId = value.slice("KB-PICKUP:".length).trim();
    const [order] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.publicId, publicId),
          eq(orders.storeId, session.storeId),
        ),
      )
      .limit(1);
    if (!order) {
      return {
        ok: false,
        error: `No pickup order ${publicId} in ${session.storeName}.`,
      };
    }
    const loaded = await loadOrder(session.storeId, order.id);
    if (!loaded) return { ok: false, error: "Order could not be loaded." };
    return { ok: true, kind: "pickup", order: loaded };
  }

  if (/^KB-[A-Z0-9]{4,10}$/.test(value)) {
    return lookupScanAction(`KB-PICKUP:${value}`);
  }

  if (value.startsWith("KB-AISLE:")) {
    const slug = value
      .slice("KB-AISLE:".length)
      .trim()
      .toLowerCase();
    const data = await getWalkCategory(session.storeId, slug);
    if (!data) {
      return { ok: false, error: `No aisle labelled “${slug}”.` };
    }
    return {
      ok: true,
      kind: "aisle",
      category: {
        slug: data.category.slug,
        name: data.category.name,
        emoji: data.category.emoji,
        itemCount: data.category.itemCount,
      },
      href: `/staff/walk/${data.category.slug}`,
    };
  }

  const barcode = value.startsWith("KB-PRODUCT:")
    ? value.slice("KB-PRODUCT:".length).trim()
    : value;

  if (!/^\d{8,14}$/.test(barcode)) {
    return {
      ok: false,
      error:
        "Unrecognised code. Use a pickup QR, shelf label, or product barcode.",
    };
  }

  const [row] = await db
    .select({
      storeProductId: storeProducts.id,
      slug: products.slug,
      name: products.name,
      emoji: products.emoji,
      unitLabel: products.unitLabel,
      pricePaise: storeProducts.pricePaise,
      stockState: storeProducts.stockState,
      qtyEstimate: storeProducts.qtyEstimate,
      aisle: storeProducts.aisle,
      shelf: storeProducts.shelf,
      categoryName: categories.name,
    })
    .from(storeProducts)
    .innerJoin(products, eq(products.id, storeProducts.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(
      and(
        eq(storeProducts.storeId, session.storeId),
        eq(products.barcode, barcode),
      ),
    )
    .limit(1);

  if (!row) {
    return {
      ok: false,
      error: `No product with barcode ${barcode} in this store.`,
      code: barcode,
    };
  }

  return { ok: true, kind: "product", product: row };
}

export type ScanActionState = {
  error: string | null;
  success: string | null;
  order: ScanOrder | null;
};

export async function confirmPaymentAction(
  _previous: ScanActionState,
  formData: FormData,
): Promise<ScanActionState> {
  const session = await requireStoreRole(["owner", "manager", "picker"]);
  const orderId = String(formData.get("orderId") ?? "");
  const method = String(formData.get("method") ?? "cash");
  if (!orderId) {
    return { error: "Missing order.", success: null, order: null };
  }
  if (!["cash", "upi", "card"].includes(method)) {
    return { error: "Choose a valid payment method.", success: null, order: null };
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.id, orderId), eq(orders.storeId, session.storeId)),
    )
    .limit(1);
  if (!order) {
    return { error: "Order not found in this store.", success: null, order: null };
  }
  if (order.status !== "ready") {
    return {
      error: "Payment can only be recorded when the order is ready at the counter.",
      success: null,
      order: null,
    };
  }
  if (order.paymentStatus === "paid") {
    const loaded = await loadOrder(session.storeId, order.id);
    return {
      error: "Payment is already recorded for this order.",
      success: null,
      order: loaded,
    };
  }

  const now = new Date();
  const updated = db.transaction((tx) => {
    const row = tx
      .update(orders)
      .set({
        paymentStatus: "paid",
        paymentConfirmedAt: now,
        paymentConfirmedBy: session.name,
        updatedAt: now,
      })
      .where(
        and(
          eq(orders.id, order.id),
          eq(orders.storeId, session.storeId),
          eq(orders.paymentStatus, "pending"),
          eq(orders.status, "ready"),
        ),
      )
      .returning({ id: orders.id })
      .get();

    if (!row) return false;

    tx.insert(orderEvents)
      .values({
        orderId: order.id,
        status: "ready",
        note: `Payment received at counter (${method.toUpperCase()})`,
        actor: session.name,
        createdAt: now,
      })
      .run();

    return true;
  });

  if (!updated) {
    const loaded = await loadOrder(session.storeId, order.id);
    return {
      error:
        "Payment could not be recorded — the order changed. Re-scan it and try again.",
      success: null,
      order: loaded,
    };
  }

  const loaded = await loadOrder(session.storeId, order.id);
  revalidatePath("/staff/orders");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.publicId}`);
  revalidatePath(`/order/${order.publicId}`);

  return {
    error: null,
    success: `Payment recorded by ${session.name}. Now confirm the handover.`,
    order: loaded,
  };
}

export async function confirmPickupAction(
  _previous: ScanActionState,
  formData: FormData,
): Promise<ScanActionState> {
  const session = await requireStoreRole(["owner", "manager", "picker"]);
  const orderId = String(formData.get("orderId") ?? "");
  const verified = formData.get("verified") === "on";
  if (!orderId) {
    return { error: "Missing order.", success: null, order: null };
  }
  if (!verified) {
    return {
      error: "Confirm that you checked the customer's name or phone number.",
      success: null,
      order: null,
    };
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.id, orderId), eq(orders.storeId, session.storeId)),
    )
    .limit(1);
  if (!order) {
    return { error: "Order not found in this store.", success: null, order: null };
  }
  if (order.pickedUpAt || order.status === "completed") {
    const loaded = await loadOrder(session.storeId, order.id);
    return {
      error: "This order has already been collected. Duplicate pickup blocked.",
      success: null,
      order: loaded,
    };
  }
  if (order.status !== "ready") {
    return {
      error: "Order is not ready for handover yet.",
      success: null,
      order: null,
    };
  }
  if (order.paymentStatus !== "paid") {
    return {
      error: "Record payment before confirming pickup.",
      success: null,
      order: null,
    };
  }

  const now = new Date();
  const updated = db.transaction((tx) => {
    const row = tx
      .update(orders)
      .set({
        status: "completed",
        pickedUpAt: now,
        pickedUpBy: session.name,
        updatedAt: now,
      })
      .where(
        and(
          eq(orders.id, order.id),
          eq(orders.storeId, session.storeId),
          eq(orders.status, "ready"),
          eq(orders.paymentStatus, "paid"),
          isNull(orders.pickedUpAt),
        ),
      )
      .returning({ id: orders.id })
      .get();

    if (!row) return false;

    tx.insert(orderEvents)
      .values({
        orderId: order.id,
        status: "completed",
        note: `Pickup verified and completed by ${session.name}`,
        actor: session.name,
        createdAt: now,
      })
      .run();

    return true;
  });

  if (!updated) {
    const loaded = await loadOrder(session.storeId, order.id);
    return {
      error:
        "Pickup could not be completed — the order changed. Re-scan before retrying.",
      success: null,
      order: loaded,
    };
  }

  const loaded = await loadOrder(session.storeId, order.id);
  revalidatePath("/staff");
  revalidatePath("/staff/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.publicId}`);
  revalidatePath(`/order/${order.publicId}`);

  return {
    error: null,
    success: "Pickup complete. The shopper's tracking page now shows collected.",
    order: loaded,
  };
}
