import {
  and,
  asc,
  desc,
  eq,
  gte,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "./index";
import {
  authAccounts,
  authEvents,
  authSessions,
  orderEvents,
  orderItems,
  orders,
  orgs,
  staff,
  storeProducts,
  stores,
  supportRequests,
} from "./schema";

export async function getPlatformSummary() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);

  const [
    orgRows,
    storeRows,
    staffRows,
    accountRows,
    sessionRows,
    orderRows,
    supportRows,
  ] = await Promise.all([
    db.select().from(orgs),
    db.select().from(stores),
    db.select({ count: sql<number>`count(*)` }).from(staff),
    db.select({ count: sql<number>`count(*)` }).from(authAccounts),
    db
      .select({ count: sql<number>`count(*)` })
      .from(authSessions)
      .where(gte(authSessions.expiresAt, new Date())),
    db.select().from(orders),
    db.select().from(supportRequests),
  ]);

  const activeOrders = orderRows.filter(
    (order) => order.status !== "cancelled",
  );
  const gmvPaise = activeOrders.reduce(
    (sum, order) => sum + order.totalPaise,
    0,
  );
  const ordersToday = orderRows.filter(
    (order) => order.createdAt >= startOfToday,
  );
  const ordersThisWeek = orderRows.filter(
    (order) => order.createdAt >= weekAgo,
  );
  const paidOrders = orderRows.filter(
    (order) => order.paymentStatus === "paid",
  );

  return {
    orgCount: orgRows.length,
    trialOrgs: orgRows.filter(
      (org) => !["active", "cancelled"].includes(org.subscriptionStatus),
    ).length,
    storeCount: storeRows.length,
    activeStores: storeRows.filter((store) => store.isActive).length,
    suspendedStores: storeRows.filter((store) => !store.isActive).length,
    staffCount: Number(staffRows[0]?.count ?? 0),
    accountCount: Number(accountRows[0]?.count ?? 0),
    activeSessions: Number(sessionRows[0]?.count ?? 0),
    orderCount: orderRows.length,
    gmvPaise,
    ordersToday: ordersToday.length,
    ordersThisWeek: ordersThisWeek.length,
    paidOrders: paidOrders.length,
    openSupport: supportRows.filter((row) => row.status !== "resolved").length,
    supportTotal: supportRows.length,
    orgs: orgRows,
    stores: storeRows,
    orders: orderRows,
    support: supportRows,
  };
}

const storeUsage = {
  orgId: orgs.id,
  orgName: orgs.name,
  orgPlan: orgs.plan,
  orgStatus: orgs.subscriptionStatus,
  storeId: stores.id,
  storeName: stores.name,
  storeSlug: stores.slug,
  locality: stores.locality,
  city: stores.city,
  isActive: stores.isActive,
  suspendedReason: stores.suspendedReason,
  createdAt: stores.createdAt,
  productCount: sql<number>`(select count(*) from store_products where store_products.store_id = stores.id and store_products.is_archived = 0)`,
  staffCount: sql<number>`(select count(*) from staff where staff.store_id = stores.id)`,
  orderCount: sql<number>`(select count(*) from orders where orders.store_id = stores.id)`,
  orderValuePaise: sql<number>`(select coalesce(sum(total_paise), 0) from orders where orders.store_id = stores.id and orders.status <> 'cancelled')`,
  lastOrderAt: sql<number | null>`(select max(created_at) from orders where orders.store_id = stores.id)`,
  openSupport: sql<number>`(select count(*) from support_requests where support_requests.store_id = stores.id and support_requests.status <> 'resolved')`,
};

export type PlatformStore = {
  orgId: string;
  orgName: string;
  orgPlan: string;
  orgStatus: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  locality: string;
  city: string;
  isActive: boolean;
  suspendedReason: string | null;
  createdAt: Date;
  productCount: number;
  staffCount: number;
  orderCount: number;
  orderValuePaise: number;
  lastOrderAt: number | null;
  openSupport: number;
};

export async function getPlatformStores(): Promise<PlatformStore[]> {
  const rows = await db
    .select(storeUsage)
    .from(stores)
    .innerJoin(orgs, eq(orgs.id, stores.orgId))
    .orderBy(desc(stores.createdAt));

  return rows.map((row) => ({
    ...row,
    isActive: Boolean(row.isActive),
    productCount: Number(row.productCount ?? 0),
    staffCount: Number(row.staffCount ?? 0),
    orderCount: Number(row.orderCount ?? 0),
    orderValuePaise: Number(row.orderValuePaise ?? 0),
    lastOrderAt: row.lastOrderAt ? Number(row.lastOrderAt) : null,
    openSupport: Number(row.openSupport ?? 0),
  }));
}

export async function getPlatformOrgs() {
  const rows = await db
    .select({
      org: orgs,
      storeCount: sql<number>`(select count(*) from stores where stores.org_id = orgs.id)`,
      activeStoreCount: sql<number>`(select count(*) from stores where stores.org_id = orgs.id and stores.is_active = 1)`,
      accountCount: sql<number>`(select count(*) from auth_accounts where auth_accounts.org_id = orgs.id)`,
      orderCount: sql<number>`(select count(*) from orders inner join stores s on s.id = orders.store_id where s.org_id = orgs.id)`,
      orderValuePaise: sql<number>`(select coalesce(sum(orders.total_paise), 0) from orders inner join stores s on s.id = orders.store_id where s.org_id = orgs.id and orders.status <> 'cancelled')`,
      openSupport: sql<number>`(select count(*) from support_requests where support_requests.org_id = orgs.id and support_requests.status <> 'resolved')`,
      lastOrderAt: sql<number | null>`(select max(orders.created_at) from orders inner join stores s on s.id = orders.store_id where s.org_id = orgs.id)`,
    })
    .from(orgs)
    .orderBy(asc(orgs.createdAt));

  return rows.map((row) => ({
    ...row,
    storeCount: Number(row.storeCount ?? 0),
    activeStoreCount: Number(row.activeStoreCount ?? 0),
    accountCount: Number(row.accountCount ?? 0),
    orderCount: Number(row.orderCount ?? 0),
    orderValuePaise: Number(row.orderValuePaise ?? 0),
    openSupport: Number(row.openSupport ?? 0),
    lastOrderAt: row.lastOrderAt ? Number(row.lastOrderAt) : null,
  }));
}

export async function getPlatformOrg(id: string) {
  const [org] = await db.select().from(orgs).where(eq(orgs.id, id)).limit(1);
  if (!org) return null;

  const [storeRows, accountRows, supportRows, usageRows] = await Promise.all([
    getPlatformStores(),
    db
      .select()
      .from(authAccounts)
      .where(eq(authAccounts.orgId, org.id))
      .orderBy(asc(authAccounts.createdAt)),
    db
      .select()
      .from(supportRequests)
      .where(eq(supportRequests.orgId, org.id))
      .orderBy(desc(supportRequests.createdAt)),
    db
      .select({
        storeId: stores.id,
        orderCount: sql<number>`(select count(*) from orders where orders.store_id = stores.id)`,
        orderValuePaise: sql<number>`(select coalesce(sum(total_paise), 0) from orders where orders.store_id = stores.id and orders.status <> 'cancelled')`,
        lastOrderAt: sql<number | null>`(select max(created_at) from orders where orders.store_id = stores.id)`,
      })
      .from(stores)
      .where(eq(stores.orgId, org.id)),
  ]);

  const usageMap = new Map(usageRows.map((row) => [row.storeId, row]));

  return {
    org,
    stores: storeRows
      .filter((store) => store.orgId === org.id)
      .map((store) => ({
        ...store,
        orderCount: Number(usageMap.get(store.storeId)?.orderCount ?? 0),
        orderValuePaise: Number(
          usageMap.get(store.storeId)?.orderValuePaise ?? 0,
        ),
        lastOrderAt: usageMap.get(store.storeId)?.lastOrderAt
          ? Number(usageMap.get(store.storeId)?.lastOrderAt)
          : null,
      })),
    accounts: accountRows,
    support: supportRows,
  };
}

export async function getPlatformSupport() {
  const rows = await db
    .select({
      request: supportRequests,
      orgName: orgs.name,
      storeName: stores.name,
    })
    .from(supportRequests)
    .innerJoin(orgs, eq(orgs.id, supportRequests.orgId))
    .leftJoin(stores, eq(stores.id, supportRequests.storeId))
    .orderBy(desc(supportRequests.createdAt));

  return rows;
}

export async function getPlatformUsage(since: Date) {
  const [allStores, recentOrders, platformOrders, counts] = await Promise.all([
    getPlatformStores(),
    db
      .select({
        id: orders.id,
        storeId: orders.storeId,
        status: orders.status,
        totalPaise: orders.totalPaise,
        paymentStatus: orders.paymentStatus,
        pickedUpAt: orders.pickedUpAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(gte(orders.createdAt, since))
      .orderBy(desc(orders.createdAt)),
    db
      .select({
        publicId: orders.publicId,
        createdAt: orders.createdAt,
        customerName: orders.customerName,
        status: orders.status,
        totalPaise: orders.totalPaise,
        storeName: stores.name,
        orgName: orgs.name,
      })
      .from(orders)
      .innerJoin(stores, eq(stores.id, orders.storeId))
      .innerJoin(orgs, eq(orgs.id, stores.orgId))
      .orderBy(desc(orders.createdAt))
      .limit(25),
    db
      .select({
        itemRows: sql<number>`count(*)`,
        units: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(gte(orders.createdAt, since)),
  ]);

  const days: {
    label: string;
    iso: string;
    orders: number;
    valuePaise: number;
  }[] = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const dayOrders = recentOrders.filter(
      (order) =>
        order.createdAt >= day && order.createdAt < next,
    );
    days.push({
      label: day.toLocaleDateString("en-IN", { weekday: "short" }),
      iso: day.toISOString().slice(0, 10),
      orders: dayOrders.length,
      valuePaise: dayOrders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + order.totalPaise, 0),
    });
  }

  const perStore = allStores
    .map((store) => {
      const storeOrders = recentOrders.filter(
        (order) => order.storeId === store.storeId,
      );
      const value = storeOrders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + order.totalPaise, 0);
      return {
        ...store,
        recentOrders: storeOrders.length,
        recentValuePaise: value,
        averageBasket:
          storeOrders.filter((order) => order.status !== "cancelled").length > 0
            ? Math.round(
                value /
                  storeOrders.filter((order) => order.status !== "cancelled")
                    .length,
              )
            : 0,
      };
    })
    .sort((a, b) => b.recentValuePaise - a.recentValuePaise);

  return {
    days,
    perStore,
    recentOrders: platformOrders,
    itemRows: Number(counts[0]?.itemRows ?? 0),
    units: Number(counts[0]?.units ?? 0),
    sinceOrders: recentOrders.length,
  };
}

export async function getPlatformHealth() {
  const dayAgo = new Date(Date.now() - 86_400_000);
  const [counts, authRows, sessions, lastOrder, failedLogins] =
    await Promise.all([
      Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(orgs),
        db.select({ count: sql<number>`count(*)` }).from(stores),
        db.select({ count: sql<number>`count(*)` }).from(authAccounts),
        db.select({ count: sql<number>`count(*)` }).from(staff),
        db.select({ count: sql<number>`count(*)` }).from(storeProducts),
        db.select({ count: sql<number>`count(*)` }).from(orders),
        db.select({ count: sql<number>`count(*)` }).from(orderItems),
        db.select({ count: sql<number>`count(*)` }).from(authEvents),
      ]),
      db
        .select({
          event: authEvents.event,
          count: sql<number>`count(*)`,
        })
        .from(authEvents)
        .where(gte(authEvents.createdAt, dayAgo))
        .groupBy(authEvents.event),
      db
        .select({
          active: sql<number>`sum(case when expires_at > ${Date.now()} then 1 else 0 end)`,
          expired: sql<number>`sum(case when expires_at <= ${Date.now()} then 1 else 0 end)`,
        })
        .from(authSessions),
      db
        .select({
          publicId: orders.publicId,
          createdAt: orders.createdAt,
          storeName: stores.name,
        })
        .from(orders)
        .innerJoin(stores, eq(stores.id, orders.storeId))
        .orderBy(desc(orders.createdAt))
        .limit(1),
      db
        .select({ count: sql<number>`count(*)` })
        .from(authEvents)
        .where(
          and(
            gte(authEvents.createdAt, dayAgo),
            eq(authEvents.event, "login_failed"),
          ),
        ),
    ]);

  const tableCounts = counts.map((rows) => Number(rows[0]?.count ?? 0));

  return {
    orgs: tableCounts[0],
    stores: tableCounts[1],
    accounts: tableCounts[2],
    staff: tableCounts[3],
    storeProducts: tableCounts[4],
    orders: tableCounts[5],
    orderItems: tableCounts[6],
    authEvents: tableCounts[7],
    authToday: authRows.map((row) => ({
      event: row.event,
      count: Number(row.count ?? 0),
    })),
    activeSessions: Number(sessions[0]?.active ?? 0),
    expiredSessions: Number(sessions[0]?.expired ?? 0),
    lastOrder: lastOrder[0] ?? null,
    failedLogins24h: Number(failedLogins[0]?.count ?? 0),
  };
}

export type PlatformAuditEntry = {
  id: string;
  at: Date;
  kind: "auth" | "order" | "support";
  actor: string;
  title: string;
  detail: string;
  orgName: string | null;
  storeName: string | null;
};

export async function getPlatformAudit(
  limit = 120,
): Promise<PlatformAuditEntry[]> {
  const [authRows, orderRows, supportRows] = await Promise.all([
    db
      .select({
        id: authEvents.id,
        at: authEvents.createdAt,
        actor: authEvents.actorName,
        event: authEvents.event,
        detail: authEvents.detail,
        ip: authEvents.ip,
        orgName: orgs.name,
        storeName: stores.name,
        accountName: authAccounts.name,
      })
      .from(authEvents)
      .leftJoin(authAccounts, eq(authAccounts.id, authEvents.accountId))
      .leftJoin(stores, eq(stores.id, authAccounts.storeId))
      .leftJoin(orgs, eq(orgs.id, authAccounts.orgId))
      .orderBy(desc(authEvents.createdAt))
      .limit(limit),
    db
      .select({
        id: orderEvents.id,
        at: orderEvents.createdAt,
        actor: orderEvents.actor,
        status: orderEvents.status,
        note: orderEvents.note,
        publicId: orders.publicId,
        orgName: orgs.name,
        storeName: stores.name,
      })
      .from(orderEvents)
      .innerJoin(orders, eq(orders.id, orderEvents.orderId))
      .innerJoin(stores, eq(stores.id, orders.storeId))
      .innerJoin(orgs, eq(orgs.id, stores.orgId))
      .orderBy(desc(orderEvents.createdAt))
      .limit(limit),
    db
      .select({
        id: supportRequests.id,
        at: supportRequests.createdAt,
        actor: supportRequests.createdBy,
        subject: supportRequests.subject,
        status: supportRequests.status,
        priority: supportRequests.priority,
        orgName: orgs.name,
        storeName: stores.name,
      })
      .from(supportRequests)
      .innerJoin(orgs, eq(orgs.id, supportRequests.orgId))
      .leftJoin(stores, eq(stores.id, supportRequests.storeId))
      .orderBy(desc(supportRequests.createdAt))
      .limit(limit),
  ]);

  const entries: PlatformAuditEntry[] = [
    ...authRows.map((row) => ({
      id: `auth-${row.id}`,
      at: row.at,
      kind: "auth" as const,
      actor: row.actor ?? row.accountName ?? "Unknown",
      title: `Access · ${row.event.replaceAll("_", " ")}`,
      detail: `${row.detail ?? "Authentication event"}${row.ip ? ` · ${row.ip}` : ""}`,
      orgName: row.orgName,
      storeName: row.storeName,
    })),
    ...orderRows.map((row) => ({
      id: `order-${row.id}`,
      at: row.at,
      kind: "order" as const,
      actor: row.actor,
      title: `Order ${row.publicId} · ${row.status}`,
      detail: row.note ?? "Order status updated.",
      orgName: row.orgName,
      storeName: row.storeName,
    })),
    ...supportRows.map((row) => ({
      id: `support-${row.id}`,
      at: row.at,
      kind: "support" as const,
      actor: row.actor,
      title: `Support · ${row.subject}`,
      detail: `Priority ${row.priority} · status ${row.status.replaceAll("_", " ")}`,
      orgName: row.orgName,
      storeName: row.storeName,
    })),
  ];

  return entries
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
}

export async function getPlatformFilteredStores(search?: string) {
  const stores = await getPlatformStores();
  const q = search?.trim().toLowerCase();
  if (!q) return stores;
  return stores.filter((store) =>
    `${store.storeName} ${store.orgName} ${store.locality} ${store.city}`
      .toLowerCase()
      .includes(q),
  );
}

export function platformStoreWhere(storeId: string, extra?: SQL) {
  return extra ? and(eq(orders.storeId, storeId), extra) : eq(orders.storeId, storeId);
}
