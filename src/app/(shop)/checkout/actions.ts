"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  orderEvents,
  orderItems,
  orders,
  products,
  storeProducts,
} from "@/db/schema";
import { getStore } from "@/db/queries";
import { publicOrderId } from "@/lib/utils";

export type PlaceOrderState = {
  error: string | null;
};

const MAX_PER_ITEM = 20;

const itemSchema = z.object({
  storeProductId: z.string().min(1),
  quantity: z.number().int().min(1).max(MAX_PER_ITEM),
});

const payloadSchema = z.array(itemSchema).min(1).max(60);

class OrderValidationError extends Error {}

export async function placeOrder(
  _previous: PlaceOrderState,
  formData: FormData,
): Promise<PlaceOrderState> {
  const store = await getStore();
  if (!store) {
    return { error: "This store isn't accepting orders right now." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const slot = String(formData.get("slot") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const rawItems = String(formData.get("items") ?? "[]");

  if (name.length < 2) {
    return { error: "Please enter the name you'll use at the counter." };
  }

  const phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    return { error: "Enter a valid phone number (10 digits, or with +91)." };
  }

  if (!slot) {
    return { error: "Choose a pickup slot." };
  }

  if (note.length > 300) {
    return { error: "Keep the note under 300 characters." };
  }

  let parsedItems: z.infer<typeof payloadSchema>;
  try {
    parsedItems = payloadSchema.parse(JSON.parse(rawItems));
  } catch {
    return {
      error: "Your basket changed. Please review it and try again.",
    };
  }

  const quantities = new Map<string, number>();
  for (const item of parsedItems) {
    quantities.set(
      item.storeProductId,
      (quantities.get(item.storeProductId) ?? 0) + item.quantity,
    );
  }

  for (const quantity of quantities.values()) {
    if (quantity > MAX_PER_ITEM) {
      return {
        error: `You can order up to ${MAX_PER_ITEM} of a single item.`,
      };
    }
  }

  let publicId = "";

  try {
    /*
     * Read, validate and write in one transaction. A product whose stock
     * state, archive flag or price changed between the shopper's add-to-cart
     * and checkout is rejected rather than silently ordered.
     */
    const placed = db.transaction((tx) => {
      const ids = [...quantities.keys()];
      const rows = tx
        .select({
          id: storeProducts.id,
          pricePaise: storeProducts.pricePaise,
          stockState: storeProducts.stockState,
          isArchived: storeProducts.isArchived,
          productName: products.name,
          unitLabel: products.unitLabel,
          emoji: products.emoji,
        })
        .from(storeProducts)
        .innerJoin(products, eq(products.id, storeProducts.productId))
        .where(
          and(
            eq(storeProducts.storeId, store.id),
            inArray(storeProducts.id, ids),
          ),
        )
        .all();

      if (rows.length !== ids.length) {
        throw new OrderValidationError(
          "One or more items are no longer in this store's catalog. Please review your basket.",
        );
      }

      const archived = rows.find((row) => row.isArchived);
      if (archived) {
        throw new OrderValidationError(
          `${archived.productName} is no longer available. Remove it from your basket and try again.`,
        );
      }

      const outOfStock = rows.find((row) => row.stockState === "out");
      if (outOfStock) {
        throw new OrderValidationError(
          `${outOfStock.productName} just went out of stock. Remove it from your basket and try again.`,
        );
      }

      const lineItems = rows.map((row) => {
        const quantity = quantities.get(row.id) ?? 1;
        return {
          storeProductId: row.id,
          name: row.productName,
          unitLabel: row.unitLabel,
          emoji: row.emoji,
          quantity,
          unitPricePaise: row.pricePaise,
          lineTotalPaise: row.pricePaise * quantity,
        };
      });

      const subtotal = lineItems.reduce(
        (sum, item) => sum + item.lineTotalPaise,
        0,
      );

      let publicId = "";
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const candidate = publicOrderId();
        const existing = tx
          .select({ id: orders.id })
          .from(orders)
          .where(eq(orders.publicId, candidate))
          .limit(1)
          .get();
        if (!existing) {
          publicId = candidate;
          break;
        }
      }

      if (!publicId) {
        throw new Error("Could not generate a unique order ID");
      }

      const order = tx
        .insert(orders)
        .values({
          publicId,
          storeId: store.id,
          customerName: name,
          customerPhone: phone,
          mode: "pickup",
          status: "placed",
          pickupSlot: slot,
          note: note || null,
          subtotalPaise: subtotal,
          feePaise: 0,
          totalPaise: subtotal,
        })
        .returning()
        .get();

      tx.insert(orderItems)
        .values(
          lineItems.map((item) => ({
            orderId: order.id,
            ...item,
          })),
        )
        .run();

      tx.insert(orderEvents)
        .values({
          orderId: order.id,
          status: "placed",
          note: "Pickup order placed from the storefront",
          actor: "Customer",
        })
        .run();

      return { publicId };
    });

    publicId = placed.publicId;
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return { error: error.message };
    }
    console.error("placeOrder failed", error);
    return {
      error:
        "We couldn't place the order. Please try again — your basket is still here.",
    };
  }

  revalidatePath("/staff");
  revalidatePath("/staff/orders");
  redirect(`/order/${publicId}`);
}
