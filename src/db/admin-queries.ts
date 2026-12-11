import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  like,
  lt,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "./index";
import {
  authAccounts,
  authEvents,
  categories,
  freshnessWalks,
  inventoryEvents,
  orderEvents,
  orderItems,
  orders,
  products,
  staff,
  stockAuditItems,
  stockAudits,
  storeProducts,
  stores,
  type OrderStatus,
} from "./schema";
import { getCatalog, getCategories, getOrders, getStoreHealth } from "./queries";

export type AdminOrderFilters = {
  q?: string;
  status?: string;
  page?: number;
  perPage?: number;
};

const orderStatuses: OrderStatus[] = [
  "placed",
  "accepted",
  "picking",
  "packed",
  "ready",
  "completed",
  "cancelled",
];

export async function getAdminOrders(
  storeId: string,
  filters: AdminOrderFilters = {},
) {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = Math.min(50, Math.max(5, filters.perPage ?? 10));
  const q = filters.q?.trim() ?? "";
  const status =
    filters.status && orderStatuses.includes(filters.status as OrderStatus)
      ? (filters.status as OrderStatus)
      : null;

  const conditions: SQL[] = [eq(orders.storeId, storeId)];
  if (status) conditions.push(eq(orders.status, status));
  if (q) {
    conditions.push(
      or(
        like(orders.publicId, `%${q}%`),
        like(orders.customerName, `%${q}%`),
        like(orders.customerPhone, `%${q}%`),
      )!,
    );
  }
  const where = and(...conditions);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(orders)
    .where(where);

  const rows = await db
    .select()
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const counts =
    rows.length > 0
      ? await db
          .select({
            orderId: orderItems.orderId,
            itemCount: sql<number>`count(*)`,
            unitCount: sql<number>`sum(${orderItems.quantity})`,
          })
          .from(orderItems)
          .where(
            inArray(
              orderItems.orderId,
              rows.map((row) => row.id),
            ),
          )
          .groupBy(orderItems.orderId)
      : [];

  const countMap = new Map(
    counts.map((row) => [
      row.orderId,
      {
        itemCount: Number(row.itemCount ?? 0),
        unitCount: Number(row.unitCount ?? 0),
      },
    ]),
  );

  const totalCount = Number(total ?? 0);

  return {
    orders: rows.map((order) => ({
      ...order,
      ...(countMap.get(order.id) ?? { itemCount: 0, unitCount: 0 }),
    })),
    total: totalCount,
    page,
    perPage,
    pages: Math.max(1, Math.ceil(totalCount / perPage)),
    q,
    status: status ?? "",
  };
}

export async function getAdminOrder(storeId: string, publicId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.storeId, storeId), eq(orders.publicId, publicId)))
    .limit(1);
  if (!order) return null;

  const [items, events] = await Promise.all([
    db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.createdAt)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt)),
  ]);

  return { order, items, events };
}

export async function getAdminCatalog(
  storeId: string,
  filters: {
    q?: string;
    state?: string;
    category?: string;
    page?: number;
    perPage?: number;
  } = {},
) {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = Math.min(60, Math.max(10, filters.perPage ?? 12));
  const q = filters.q?.trim().toLowerCase() ?? "";
  const state = filters.state ?? "";
  const category = filters.category ?? "";

  const [items, categoryRows] = await Promise.all([
    getCatalog(storeId),
    getCategories(storeId),
  ]);

  const filtered = items.filter((item) => {
    if (q) {
      const haystack =
        `${item.name} ${item.slug} ${item.barcode ?? ""} ${item.aisle}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (state && item.stockState !== state) return false;
    if (category && item.categorySlug !== category) return false;
    return true;
  });

  const total = filtered.length;
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  return {
    items: paged,
    categories: categoryRows,
    total,
    page,
    perPage,
    pages: Math.max(1, Math.ceil(total / perPage)),
    q: filters.q ?? "",
    state,
    category,
  };
}

export async function getAdminCatalogItem(storeId: string, id: string) {
  const items = await getCatalog(storeId);
  return items.find((item) => item.storeProductId === id) ?? null;
}

export async function getInventoryEvents(storeId: string, limit = 40) {
  return db
    .select({
      id: inventoryEvents.id,
      oldState: inventoryEvents.oldState,
      newState: inventoryEvents.newState,
      oldQty: inventoryEvents.oldQty,
      newQty: inventoryEvents.newQty,
      source: inventoryEvents.source,
      note: inventoryEvents.note,
      actor: inventoryEvents.actor,
      createdAt: inventoryEvents.createdAt,
      name: products.name,
      emoji: products.emoji,
      slug: products.slug,
      storeProductId: storeProducts.id,
      aisle: storeProducts.aisle,
    })
    .from(inventoryEvents)
    .innerJoin(
      storeProducts,
      eq(storeProducts.id, inventoryEvents.storeProductId),
    )
    .innerJoin(products, eq(products.id, storeProducts.productId))
    .where(eq(storeProducts.storeId, storeId))
    .orderBy(desc(inventoryEvents.createdAt))
    .limit(limit);
}

export async function getStockAudits(storeId: string) {
  const rows = await db
    .select()
    .from(stockAudits)
    .where(eq(stockAudits.storeId, storeId))
    .orderBy(desc(stockAudits.createdAt));

  const ids = rows.map((row) => row.id);
  const items =
    ids.length > 0
      ? await db
          .select({
            item: stockAuditItems,
            name: products.name,
            emoji: products.emoji,
            slug: products.slug,
            aisle: storeProducts.aisle,
            unitLabel: products.unitLabel,
          })
          .from(stockAuditItems)
          .innerJoin(
            storeProducts,
            eq(storeProducts.id, stockAuditItems.storeProductId),
          )
          .innerJoin(products, eq(products.id, storeProducts.productId))
          .where(inArray(stockAuditItems.auditId, ids))
          .orderBy(asc(stockAuditItems.id))
      : [];

  return rows.map((audit) => ({
    ...audit,
    items: items.filter((row) => row.item.auditId === audit.id),
    accuracy:
      audit.checkedCount > 0
        ? Math.round((audit.correctCount / audit.checkedCount) * 100)
        : null,
  }));
}

export async function getStockAudit(storeId: string, auditId: string) {
  const [audit] = await db
    .select()
    .from(stockAudits)
    .where(and(eq(stockAudits.id, auditId), eq(stockAudits.storeId, storeId)))
    .limit(1);
  if (!audit) return null;

  const items = await db
    .select({
      item: stockAuditItems,
      name: products.name,
      emoji: products.emoji,
      slug: products.slug,
      aisle: storeProducts.aisle,
      shelf: storeProducts.shelf,
      unitLabel: products.unitLabel,
      currentState: storeProducts.stockState,
    })
    .from(stockAuditItems)
    .innerJoin(
      storeProducts,
      eq(storeProducts.id, stockAuditItems.storeProductId),
    )
    .innerJoin(products, eq(products.id, storeProducts.productId))
    .where(eq(stockAuditItems.auditId, audit.id))
    .orderBy(asc(stockAuditItems.id));

  return { audit, items };
}

export type AuditLogEntry = {
  id: string;
  at: Date;
  kind: "inventory" | "verification" | "order" | "auth" | "audit";
  actor: string;
  title: string;
  detail: string;
  href?: string;
};

export async function getAuditLog(
  storeId: string,
  filters: { kind?: string; q?: string; limit?: number } = {},
): Promise<AuditLogEntry[]> {
  const limit = Math.min(200, Math.max(20, filters.limit ?? 100));

  const [inventoryRows, walkRows, eventRows, accountRows] = await Promise.all([
    getInventoryEvents(storeId, limit),
    db
      .select({
        id: freshnessWalks.id,
        checkedBy: freshnessWalks.checkedBy,
        checkedAt: freshnessWalks.checkedAt,
        note: freshnessWalks.note,
        photoUrl: freshnessWalks.photoUrl,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(freshnessWalks)
      .innerJoin(categories, eq(categories.id, freshnessWalks.categoryId))
      .where(eq(freshnessWalks.storeId, storeId))
      .orderBy(desc(freshnessWalks.checkedAt))
      .limit(limit),
    db
      .select({
        id: orderEvents.id,
        status: orderEvents.status,
        note: orderEvents.note,
        actor: orderEvents.actor,
        createdAt: orderEvents.createdAt,
        publicId: orders.publicId,
      })
      .from(orderEvents)
      .innerJoin(orders, eq(orders.id, orderEvents.orderId))
      .where(eq(orders.storeId, storeId))
      .orderBy(desc(orderEvents.createdAt))
      .limit(limit),
    db
      .select({ id: authAccounts.id, name: authAccounts.name })
      .from(authAccounts)
      .where(eq(authAccounts.storeId, storeId)),
  ]);

  const accountIds = accountRows.map((row) => row.id);
  const authRows =
    accountIds.length > 0
      ? await db
          .select()
          .from(authEvents)
          .where(inArray(authEvents.accountId, accountIds))
          .orderBy(desc(authEvents.createdAt))
          .limit(limit)
      : [];

  const entries: AuditLogEntry[] = [
    ...inventoryRows.map((row) => ({
      id: `inv-${row.id}`,
      at: row.createdAt,
      kind: "inventory" as const,
      actor: row.actor,
      title: `${row.emoji} ${row.name}`,
      detail: `${row.oldState ?? "—"} → ${row.newState} · qty ${row.oldQty ?? "?"} → ${row.newQty ?? "?"}${row.note ? ` · ${row.note}` : ""}`,
      href: `/admin/inventory?q=${encodeURIComponent(row.name)}`,
    })),
    ...walkRows.map((row) => ({
      id: `walk-${row.id}`,
      at: row.checkedAt,
      kind: "verification" as const,
      actor: row.checkedBy,
      title: `Shelf walk · ${row.categoryName}`,
      detail: row.note ?? "Aisle verified with a timestamped staff walk.",
      href: `/staff/walk/${row.categorySlug}`,
    })),
    ...eventRows.map((row) => ({
      id: `order-${row.id}`,
      at: row.createdAt,
      kind: "order" as const,
      actor: row.actor,
      title: `Order ${row.publicId} · ${row.status}`,
      detail: row.note ?? "Order status updated.",
      href: `/admin/orders/${row.publicId}`,
    })),
    ...authRows.map((row) => ({
      id: `auth-${row.id}`,
      at: row.createdAt,
      kind: "auth" as const,
      actor: row.actorName ?? "Unknown",
      title: `Session · ${row.event.replaceAll("_", " ")}`,
      detail: row.detail ?? "Authentication event.",
    })),
  ];

  const q = filters.q?.trim().toLowerCase() ?? "";
  return entries
    .filter((entry) => {
      if (filters.kind && filters.kind !== "all" && entry.kind !== filters.kind) {
        return false;
      }
      if (
        q &&
        !`${entry.actor} ${entry.title} ${entry.detail}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
}

export async function getTeam(storeId: string) {
  return db
    .select({
      staff: staff,
      account: authAccounts,
    })
    .from(staff)
    .leftJoin(authAccounts, eq(authAccounts.staffId, staff.id))
    .where(eq(staff.storeId, storeId))
    .orderBy(asc(staff.createdAt));
}

export async function getStoreAlerts(storeId: string) {
  const [health, orderRows] = await Promise.all([
    getStoreHealth(storeId),
    getOrders(storeId),
  ]);

  const stale = health.categoryHealth
    .filter((row) => row.staleCount > 0)
    .map((row) => ({
      id: `stale-${row.category.id}`,
      severity: row.lastWalk ? "warning" : "critical",
      title: `${row.category.name} needs a shelf check`,
      detail: row.lastWalk
        ? `Last checked ${row.lastWalk.checkedBy ?? "staff"} · ${row.staleCount} items past the ${row.category.ttlHours}h window.`
        : "This aisle has never been verified.",
      href: `/staff/walk/${row.category.slug}`,
    }));

  const low = health.lowItems.map((item) => ({
    id: `low-${item.storeProductId}`,
    severity: "warning",
    title: `${item.name} is low`,
    detail: `${item.qtyEstimate} left · aisle ${item.aisle}. Shoppers see “Few left”.`,
    href: `/admin/catalog/${item.storeProductId}`,
  }));

  const out = health.outItems.map((item) => ({
    id: `out-${item.storeProductId}`,
    severity: "critical",
    title: `${item.name} is out of stock`,
    detail: `Aisle ${item.aisle}. Remove or replenish before the next pickup.`,
    href: `/admin/catalog/${item.storeProductId}`,
  }));

  const readyUnpaid = orderRows
    .filter(
      (order) =>
        order.status === "ready" && order.paymentStatus !== "paid",
    )
    .map((order) => ({
      id: `unpaid-${order.id}`,
      severity: "info",
      title: `Payment due on ${order.publicId}`,
      detail: `${order.customerName} · ${order.pickupSlot ?? "pickup"} · ${order.itemCount} lines.`,
      href: `/admin/orders/${order.publicId}`,
    }));

  const readyAtCounter = orderRows
    .filter((order) => order.status === "ready")
    .map((order) => ({
      id: `ready-${order.id}`,
      severity: "info",
      title: `${order.publicId} is waiting at the counter`,
      detail: `${order.customerName} · ${order.pickupSlot ?? "pickup"} · ${order.itemCount} lines.`,
      href: `/admin/orders/${order.publicId}`,
    }));

  return [...out, ...stale, ...low, ...readyUnpaid, ...readyAtCounter];
}

export async function getAdminOverview(storeId: string) {
  const [health, orderRows, events, catalog] = await Promise.all([
    getStoreHealth(storeId),
    getOrders(storeId),
    getInventoryEvents(storeId, 12),
    getCatalog(storeId),
  ]);

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);

  const liveStatuses: OrderStatus[] = [
    "placed",
    "accepted",
    "picking",
    "packed",
    "ready",
  ];
  const todayOrders = orderRows.filter(
    (order) => order.createdAt.getTime() >= startOfToday.getTime(),
  );
  const weekOrders = orderRows.filter(
    (order) => order.createdAt.getTime() >= weekAgo.getTime(),
  );
  const nonCancelled = orderRows.filter(
    (order) => order.status !== "cancelled",
  );
  const pickupValue = nonCancelled.reduce(
    (sum, order) => sum + order.totalPaise,
    0,
  );
  const todayValue = todayOrders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.totalPaise, 0);
  const averageBasket =
    nonCancelled.length > 0
      ? Math.round(pickupValue / nonCancelled.length)
      : 0;
  const collected = orderRows.filter(
    (order) => order.pickedUpAt && order.status === "completed",
  );
  const averageHandoverMinutes =
    collected.length > 0
      ? Math.round(
          collected.reduce(
            (sum, order) =>
              sum +
              ((order.pickedUpAt?.getTime() ?? 0) - order.createdAt.getTime()) /
                60_000,
            0,
          ) / collected.length,
        )
      : null;
  const paidOrders = orderRows.filter(
    (order) => order.paymentStatus === "paid",
  );
  const readyOrders = orderRows.filter((order) => order.status === "ready");
  const staleCategories = health.categoryHealth.filter(
    (row) => row.staleCount > 0,
  );
  const coverage =
    health.total > 0
      ? Math.round(((health.total - health.staleCount) / health.total) * 100)
      : 0;

  const days: { label: string; iso: string; orders: number; valuePaise: number }[] =
    [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const dayOrders = orderRows.filter((order) => {
      const time = order.createdAt.getTime();
      return time >= day.getTime() && time < next.getTime();
    });
    days.push({
      label: day.toLocaleDateString("en-IN", { weekday: "short" }),
      iso: day.toISOString().slice(0, 10),
      orders: dayOrders.length,
      valuePaise: dayOrders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + order.totalPaise, 0),
    });
  }

  return {
    health,
    orders: orderRows,
    liveOrders: orderRows.filter((order) => liveStatuses.includes(order.status)),
    todayOrders,
    weekOrders,
    pickupValue,
    todayValue,
    averageBasket,
    averageHandoverMinutes,
    paidOrderCount: paidOrders.length,
    readyOrders,
    staleCategories,
    coverage,
    events,
    catalog,
    days,
  };
}

export async function getRecentAuthEvents(storeId: string, limit = 15) {
  const accounts = await db
    .select({ id: authAccounts.id })
    .from(authAccounts)
    .where(eq(authAccounts.storeId, storeId));
  if (accounts.length === 0) return [];
  return db
    .select()
    .from(authEvents)
    .where(
      inArray(
        authEvents.accountId,
        accounts.map((row) => row.id),
      ),
    )
    .orderBy(desc(authEvents.createdAt))
    .limit(limit);
}

export async function getCatalogForExport(storeId: string) {
  return getCatalog(storeId);
}

export async function getOrdersForExport(storeId: string) {
  return getOrders(storeId);
}

export async function getAllStoresForPlatform() {
  return db
    .select({
      store: stores,
      productCount: sql<number>`(select count(*) from store_products where store_products.store_id = stores.id)`,
      staffCount: sql<number>`(select count(*) from staff where staff.store_id = stores.id)`,
      orderCount: sql<number>`(select count(*) from orders where orders.store_id = stores.id)`,
      lastOrderAt: sql<number | null>`(select max(created_at) from orders where orders.store_id = stores.id)`,
    })
    .from(stores)
    .orderBy(asc(stores.createdAt));
}

export async function getPlatformEvents(limit = 30) {
  return db
    .select()
    .from(authEvents)
    .orderBy(desc(authEvents.createdAt))
    .limit(limit);
}

export async function getOrdersSince(storeId: string, since: Date) {
  return db
    .select()
    .from(orders)
    .where(and(eq(orders.storeId, storeId), gte(orders.createdAt, since)))
    .orderBy(desc(orders.createdAt));
}

export async function getOldOpenOrders(storeId: string, before: Date) {
  return db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.storeId, storeId),
        lt(orders.createdAt, before),
        inArray(orders.status, ["placed", "accepted", "picking", "packed"]),
      ),
    )
    .orderBy(asc(orders.createdAt));
}
