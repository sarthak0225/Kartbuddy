import { getSession } from "@/lib/auth/session";
import { adminPortalRoles } from "@/lib/auth/roles";
import { getCatalog, getOrders } from "@/db/queries";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function toCsv(rows: unknown[][]) {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.storeId || !adminPortalRoles.includes(session.role)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const type = new URL(request.url).searchParams.get("type") ?? "catalog";
  const stamp = new Date().toISOString().slice(0, 10);
  let rows: unknown[][] = [];
  let filename = `kartbuddy-${type}-${stamp}.csv`;

  if (type === "orders") {
    const orders = await getOrders(session.storeId);
    rows = [
      [
        "public_id",
        "created_at",
        "customer_name",
        "customer_phone",
        "status",
        "payment_status",
        "pickup_slot",
        "item_lines",
        "units",
        "subtotal_paise",
        "total_paise",
        "payment_confirmed_at",
        "payment_confirmed_by",
        "picked_up_at",
        "picked_up_by",
        "cancel_reason",
      ],
      ...orders.map((order) => [
        order.publicId,
        order.createdAt.toISOString(),
        order.customerName,
        order.customerPhone,
        order.status,
        order.paymentStatus,
        order.pickupSlot ?? "",
        order.itemCount,
        order.unitCount,
        order.subtotalPaise,
        order.totalPaise,
        order.paymentConfirmedAt?.toISOString() ?? "",
        order.paymentConfirmedBy ?? "",
        order.pickedUpAt?.toISOString() ?? "",
        order.pickedUpBy ?? "",
        order.cancelReason ?? "",
      ]),
    ];
    filename = `kartbuddy-orders-${stamp}.csv`;
  } else if (type === "catalog") {
    const catalog = await getCatalog(session.storeId);
    rows = [
      [
        "barcode",
        "name",
        "category",
        "unit",
        "price_paise",
        "mrp_paise",
        "stock_state",
        "qty_estimate",
        "aisle",
        "shelf",
        "last_verified_at",
        "last_verified_by",
      ],
      ...catalog.map((item) => [
        item.barcode ?? "",
        item.name,
        item.categoryName,
        item.unitLabel,
        item.pricePaise,
        item.mrpPaise ?? "",
        item.stockState,
        item.qtyEstimate,
        item.aisle,
        item.shelf,
        item.lastVerifiedAt?.toISOString() ?? "",
        item.lastVerifiedBy ?? "",
      ]),
    ];
  } else {
    return new Response("Unknown export type", { status: 400 });
  }

  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
