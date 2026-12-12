import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "./index";
import {
  batches,
  categories,
  freshnessWalks,
  orderEvents,
  orderItems,
  orders,
  products,
  staff,
  storeProducts,
  stores,
  type PhotoVerificationStatus,
  type StockState,
} from "./schema";
import { getStockView } from "@/lib/stock";

export type CatalogItem = {
  storeProductId: string;
  productId: string;
  name: string;
  slug: string;
  unitLabel: string;
  description: string;
  emoji: string;
  imageUrl: string | null;
  barcode: string | null;
  pricePaise: number;
  mrpPaise: number | null;
  stockState: StockState;
  qtyEstimate: number;
  lowThreshold: number;
  aisle: string;
  shelf: string;
  lastVerifiedAt: Date | null;
  lastVerifiedBy: string | null;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryEmoji: string;
  categoryTint: string;
  categoryIsFresh: boolean;
  categoryTtlHours: number;
};

export type CategoryWithCounts = {
  id: string;
  slug: string;
  name: string;
  emoji: string;
  tint: string;
  sortOrder: number;
  isFresh: boolean;
  ttlHours: number;
  itemCount: number;
  inStockCount: number;
  lowCount: number;
};

export type WalkWithCategory = {
  id: string;
  categoryId: string;
  photoUrl: string | null;
  photoStatus: PhotoVerificationStatus | null;
  photoCapturedAt: Date | null;
  photoVerifiedAt: Date | null;
  photoRejectionReason: string | null;
  note: string | null;
  checkedBy: string;
  checkedAt: Date;
  categoryName: string;
  categorySlug: string;
  categoryEmoji: string;
  categoryTint: string;
  categoryIsFresh: boolean;
  categoryTtlHours: number;
};

const catalogSelection = {
  storeProductId: storeProducts.id,
  productId: products.id,
  name: products.name,
  slug: products.slug,
  unitLabel: products.unitLabel,
  description: products.description,
  emoji: products.emoji,
  imageUrl: products.imageUrl,
  barcode: products.barcode,
  pricePaise: storeProducts.pricePaise,
  mrpPaise: storeProducts.mrpPaise,
  stockState: storeProducts.stockState,
  qtyEstimate: storeProducts.qtyEstimate,
  lowThreshold: storeProducts.lowThreshold,
  aisle: storeProducts.aisle,
  shelf: storeProducts.shelf,
  lastVerifiedAt: storeProducts.lastVerifiedAt,
  lastVerifiedBy: storeProducts.lastVerifiedBy,
  categoryId: categories.id,
  categoryName: categories.name,
  categorySlug: categories.slug,
  categoryEmoji: categories.emoji,
  categoryTint: categories.tint,
  categoryIsFresh: categories.isFresh,
  categoryTtlHours: categories.ttlHours,
};

export async function getStore() {
  const [store] = await db
    .select()
    .from(stores)
    .where(eq(stores.isActive, true))
    .limit(1);
  return store ?? null;
}

export async function getStoreChampion(storeId: string) {
  const [champion] = await db
    .select()
    .from(staff)
    .where(
      and(
        eq(staff.storeId, storeId),
        inArray(staff.role, ["owner", "manager"]),
      ),
    )
    .orderBy(asc(staff.createdAt))
    .limit(1);
  return champion ?? null;
}

export async function getCategories(
  storeId: string,
): Promise<CategoryWithCounts[]> {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      emoji: categories.emoji,
      tint: categories.tint,
      sortOrder: categories.sortOrder,
      isFresh: categories.isFresh,
      ttlHours: categories.ttlHours,
      itemCount: sql<number>`count(${storeProducts.id})`,
      inStockCount: sql<number>`sum(case when ${storeProducts.stockState} = 'in' then 1 else 0 end)`,
      lowCount: sql<number>`sum(case when ${storeProducts.stockState} = 'low' then 1 else 0 end)`,
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .leftJoin(
      storeProducts,
      and(
        eq(storeProducts.productId, products.id),
        eq(storeProducts.storeId, storeId),
      ),
    )
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder));

  return rows.map((row) => ({
    ...row,
    itemCount: Number(row.itemCount ?? 0),
    inStockCount: Number(row.inStockCount ?? 0),
    lowCount: Number(row.lowCount ?? 0),
  }));
}

export async function getCatalog(
  storeId: string,
  options: {
    q?: string;
    category?: string;
    inStockOnly?: boolean;
    slug?: string;
    limit?: number;
  } = {},
): Promise<CatalogItem[]> {
  const conditions: SQL[] = [
    eq(storeProducts.storeId, storeId),
    eq(storeProducts.isArchived, false),
  ];

  if (options.q) {
    const term = `%${options.q.trim()}%`;
    const search = or(
      like(products.name, term),
      like(products.description, term),
      like(categories.name, term),
    );
    if (search) conditions.push(search);
  }

  if (options.category && options.category !== "all") {
    conditions.push(eq(categories.slug, options.category));
  }

  if (options.slug) {
    conditions.push(eq(products.slug, options.slug));
  }

  if (options.inStockOnly) {
    const available = or(
      eq(storeProducts.stockState, "in"),
      eq(storeProducts.stockState, "low"),
    );
    if (available) conditions.push(available);
  }

  return db
    .select(catalogSelection)
    .from(storeProducts)
    .innerJoin(products, eq(products.id, storeProducts.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...conditions))
    .orderBy(asc(categories.sortOrder), asc(products.sortOrder))
    .limit(options.limit ?? 500);
}

export async function getFeatured(
  storeId: string,
  limit = 8,
): Promise<CatalogItem[]> {
  const rows = await getCatalog(storeId, { inStockOnly: true, limit: 80 });
  return rows
    .filter((row) => {
      const view = getStockView(row, {
        isFresh: row.categoryIsFresh,
        ttlHours: row.categoryTtlHours,
      });
      return view.tone === "in";
    })
    .sort(
      (a, b) =>
        (b.lastVerifiedAt?.getTime() ?? 0) -
        (a.lastVerifiedAt?.getTime() ?? 0),
    )
    .slice(0, limit);
}

export async function getLowStock(
  storeId: string,
  limit = 4,
): Promise<CatalogItem[]> {
  const rows = await getCatalog(storeId);
  return rows.filter((row) => row.stockState === "low").slice(0, limit);
}

export async function getProduct(
  storeId: string,
  slug: string,
): Promise<{
  item: CatalogItem;
  batch: typeof batches.$inferSelect | null;
  walk: typeof freshnessWalks.$inferSelect | null;
  related: CatalogItem[];
} | null> {
  const [item] = await getCatalog(storeId, { slug, limit: 1 });
  if (!item) return null;

  const [batch] = await db
    .select()
    .from(batches)
    .where(eq(batches.storeProductId, item.storeProductId))
    .orderBy(desc(batches.receivedAt))
    .limit(1);

  const [walk] = await db
    .select()
    .from(freshnessWalks)
    .where(
      and(
        eq(freshnessWalks.storeId, storeId),
        eq(freshnessWalks.categoryId, item.categoryId),
      ),
    )
    .orderBy(desc(freshnessWalks.checkedAt))
    .limit(1);

  const relatedRows = await getCatalog(storeId, {
    category: item.categorySlug,
    limit: 20,
  });

  return {
    item,
    batch: batch ?? null,
    walk: walk ?? null,
    related: relatedRows.filter((row) => row.slug !== slug).slice(0, 4),
  };
}

export async function getLatestWalks(
  storeId: string,
): Promise<WalkWithCategory[]> {
  const rows = await db
    .select({
      id: freshnessWalks.id,
      categoryId: freshnessWalks.categoryId,
      photoUrl: freshnessWalks.photoUrl,
      photoStatus: freshnessWalks.photoStatus,
      photoCapturedAt: freshnessWalks.photoCapturedAt,
      photoVerifiedAt: freshnessWalks.photoVerifiedAt,
      photoRejectionReason: freshnessWalks.photoRejectionReason,
      note: freshnessWalks.note,
      checkedBy: freshnessWalks.checkedBy,
      checkedAt: freshnessWalks.checkedAt,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryEmoji: categories.emoji,
      categoryTint: categories.tint,
      categoryIsFresh: categories.isFresh,
      categoryTtlHours: categories.ttlHours,
    })
    .from(freshnessWalks)
    .innerJoin(categories, eq(categories.id, freshnessWalks.categoryId))
    .where(eq(freshnessWalks.storeId, storeId))
    .orderBy(desc(freshnessWalks.checkedAt));

  const seen = new Set<string>();
  return rows.filter((row) => {
    if (seen.has(row.categoryId)) return false;
    seen.add(row.categoryId);
    return true;
  });
}

export async function getPhotoReviewQueue(
  storeId: string,
  limit = 24,
): Promise<WalkWithCategory[]> {
  const rows = await db
    .select({
      id: freshnessWalks.id,
      categoryId: freshnessWalks.categoryId,
      photoUrl: freshnessWalks.photoUrl,
      photoStatus: freshnessWalks.photoStatus,
      photoCapturedAt: freshnessWalks.photoCapturedAt,
      photoVerifiedAt: freshnessWalks.photoVerifiedAt,
      photoRejectionReason: freshnessWalks.photoRejectionReason,
      note: freshnessWalks.note,
      checkedBy: freshnessWalks.checkedBy,
      checkedAt: freshnessWalks.checkedAt,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryEmoji: categories.emoji,
      categoryTint: categories.tint,
      categoryIsFresh: categories.isFresh,
      categoryTtlHours: categories.ttlHours,
    })
    .from(freshnessWalks)
    .innerJoin(categories, eq(categories.id, freshnessWalks.categoryId))
    .where(
      and(
        eq(freshnessWalks.storeId, storeId),
        isNotNull(freshnessWalks.photoUrl),
        eq(freshnessWalks.photoStatus, "pending_verification"),
      ),
    )
    .orderBy(desc(freshnessWalks.checkedAt))
    .limit(limit);

  return rows;
}

export type StoreHealth = {
  total: number;
  inCount: number;
  lowCount: number;
  outCount: number;
  staleCount: number;
  lowItems: CatalogItem[];
  outItems: CatalogItem[];
  categoryHealth: {
    category: CategoryWithCounts;
    lastWalk: WalkWithCategory | null;
    inCount: number;
    lowCount: number;
    outCount: number;
    staleCount: number;
  }[];
};

export async function getStoreHealth(storeId: string): Promise<StoreHealth> {
  const [rows, categoryRows, walks] = await Promise.all([
    getCatalog(storeId),
    getCategories(storeId),
    getLatestWalks(storeId),
  ]);

  const walkByCategory = new Map(walks.map((walk) => [walk.categoryId, walk]));
  let inCount = 0;
  let lowCount = 0;
  let outCount = 0;
  let staleCount = 0;

  for (const row of rows) {
    const view = getStockView(row, {
      isFresh: row.categoryIsFresh,
      ttlHours: row.categoryTtlHours,
    });
    if (view.tone === "in") inCount += 1;
    if (view.tone === "low") lowCount += 1;
    if (view.tone === "out") outCount += 1;
    if (view.tone === "stale") staleCount += 1;
  }

  const categoryHealth = categoryRows.map((category) => {
    const items = rows.filter((row) => row.categoryId === category.id);
    let categoryIn = 0;
    let categoryLow = 0;
    let categoryOut = 0;
    let categoryStale = 0;

    for (const item of items) {
      const view = getStockView(item, {
        isFresh: item.categoryIsFresh,
        ttlHours: item.categoryTtlHours,
      });
      if (view.tone === "in") categoryIn += 1;
      if (view.tone === "low") categoryLow += 1;
      if (view.tone === "out") categoryOut += 1;
      if (view.tone === "stale") categoryStale += 1;
    }

    return {
      category,
      lastWalk: walkByCategory.get(category.id) ?? null,
      inCount: categoryIn,
      lowCount: categoryLow,
      outCount: categoryOut,
      staleCount: categoryStale,
    };
  });

  return {
    total: rows.length,
    inCount,
    lowCount,
    outCount,
    staleCount,
    lowItems: rows.filter((row) => row.stockState === "low").slice(0, 8),
    outItems: rows.filter((row) => row.stockState === "out").slice(0, 8),
    categoryHealth,
  };
}

export async function getWalkCategory(storeId: string, categorySlug: string) {
  const allCategories = await getCategories(storeId);
  const category = allCategories.find((row) => row.slug === categorySlug);
  if (!category) return null;

  const items = await getCatalog(storeId, { category: categorySlug });
  const [walk] = await db
    .select()
    .from(freshnessWalks)
    .where(
      and(
        eq(freshnessWalks.storeId, storeId),
        eq(freshnessWalks.categoryId, category.id),
      ),
    )
    .orderBy(desc(freshnessWalks.checkedAt))
    .limit(1);

  return { category, items, walk: walk ?? null };
}

export type OrderWithCounts = typeof orders.$inferSelect & {
  itemCount: number;
  unitCount: number;
};

export async function getOrders(storeId: string): Promise<OrderWithCounts[]> {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.storeId, storeId))
    .orderBy(desc(orders.createdAt));

  if (rows.length === 0) return [];

  const counts = await db
    .select({
      orderId: orderItems.orderId,
      itemCount: sql<number>`count(*)`,
      unitCount: sql<number>`sum(${orderItems.quantity})`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(eq(orders.storeId, storeId))
    .groupBy(orderItems.orderId);

  const countMap = new Map(
    counts.map((row) => [
      row.orderId,
      {
        itemCount: Number(row.itemCount ?? 0),
        unitCount: Number(row.unitCount ?? 0),
      },
    ]),
  );

  return rows.map((order) => ({
    ...order,
    ...(countMap.get(order.id) ?? { itemCount: 0, unitCount: 0 }),
  }));
}

export async function getOrder(publicId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.publicId, publicId))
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

export type OrderWithItems = OrderWithCounts & {
  items: (typeof orderItems.$inferSelect)[];
};

export async function getOrdersWithItems(
  storeId: string,
): Promise<OrderWithItems[]> {
  const rows = await getOrders(storeId);
  if (rows.length === 0) return [];

  const itemRows = await db
    .select({ item: orderItems })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(eq(orders.storeId, storeId))
    .orderBy(asc(orderItems.createdAt));

  return rows.map((order) => ({
    ...order,
    items: itemRows
      .filter((row) => row.item.orderId === order.id)
      .map((row) => row.item),
  }));
}
