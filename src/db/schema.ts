import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .$defaultFn(() => new Date());

export type StockState = "in" | "low" | "out";
export type PhotoVerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected";
export type PhotoCaptureMethod = "live_camera" | "camera_capture";
export type OrderMode = "pickup" | "delivery";
export type OrderStatus =
  | "placed"
  | "accepted"
  | "picking"
  | "packed"
  | "ready"
  | "completed"
  | "cancelled";

export const authRoles = [
  "super_admin",
  "owner",
  "manager",
  "stock_associate",
  "picker",
  "customer",
] as const;

export type AuthRole = (typeof authRoles)[number];
export type AuthAccountKind = "staff" | "platform" | "customer";

export const orgs = pgTable("orgs", {
  id: id(),
  name: text("name").notNull(),
  plan: text("plan").notNull().default("pilot"),
  subscriptionStatus: text("subscription_status").notNull().default("trial"),
  contactName: text("contact_name"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  seatsLimit: integer("seats_limit").notNull().default(10),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const stores = pgTable(
  "stores",
  {
    id: id(),
    orgId: text("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    addressLine: text("address_line").notNull(),
    locality: text("locality").notNull(),
    city: text("city").notNull(),
    pincode: text("pincode").notNull(),
    lat: doublePrecision("lat").notNull().default(12.9352),
    lng: doublePrecision("lng").notNull().default(77.6245),
    phone: text("phone").notNull(),
    opensAt: text("opens_at").notNull().default("08:00"),
    closesAt: text("closes_at").notNull().default("22:00"),
    deliveryRadiusKm: doublePrecision("delivery_radius_km")
      .notNull()
      .default(4),
    pickupSlotCapacity: integer("pickup_slot_capacity").notNull().default(6),
    isActive: boolean("is_active").notNull().default(true),
    suspendedReason: text("suspended_reason"),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("stores_slug_idx").on(table.slug)],
);

export const staff = pgTable(
  "staff",
  {
    id: id(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role").notNull().default("stock_associate"),
    phone: text("phone").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("staff_store_idx").on(table.storeId)],
);

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: id(),
    kind: text("kind").$type<AuthAccountKind>().notNull().default("staff"),
    staffId: text("staff_id").references(() => staff.id, {
      onDelete: "cascade",
    }),
    orgId: text("org_id").references(() => orgs.id, { onDelete: "cascade" }),
    storeId: text("store_id").references(() => stores.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    role: text("role").$type<AuthRole>().notNull(),
    pinHash: text("pin_hash"),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", {
      withTimezone: true,
      mode: "date",
    }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("auth_accounts_staff_idx").on(table.staffId),
    index("auth_accounts_role_idx").on(table.role),
    index("auth_accounts_store_idx").on(table.storeId),
  ],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: id(),
    tokenHash: text("token_hash").notNull(),
    accountId: text("account_id")
      .notNull()
      .references(() => authAccounts.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    lastSeenAt: timestamp("last_seen_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .$defaultFn(() => new Date()),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_idx").on(table.tokenHash),
    index("auth_sessions_account_idx").on(table.accountId),
    index("auth_sessions_expiry_idx").on(table.expiresAt),
  ],
);

export const authEvents = pgTable(
  "auth_events",
  {
    id: id(),
    accountId: text("account_id").references(() => authAccounts.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name"),
    event: text("event").notNull(),
    detail: text("detail"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (table) => [
    index("auth_events_account_idx").on(table.accountId),
    index("auth_events_created_idx").on(table.createdAt),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    emoji: text("emoji").notNull(),
    tint: text("tint").notNull().default("green"),
    sortOrder: integer("sort_order").notNull().default(0),
    isFresh: boolean("is_fresh").notNull().default(false),
    ttlHours: integer("ttl_hours").notNull().default(48),
  },
  (table) => [uniqueIndex("categories_slug_idx").on(table.slug)],
);

export const products = pgTable(
  "products",
  {
    id: id(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    unitLabel: text("unit_label").notNull(),
    description: text("description").notNull().default(""),
    emoji: text("emoji").notNull().default("🛒"),
    imageUrl: text("image_url"),
    barcode: text("barcode"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("products_slug_idx").on(table.slug),
    uniqueIndex("products_barcode_idx").on(table.barcode),
    index("products_category_idx").on(table.categoryId),
  ],
);

export const storeProducts = pgTable(
  "store_products",
  {
    id: id(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    pricePaise: integer("price_paise").notNull(),
    mrpPaise: integer("mrp_paise"),
    stockState: text("stock_state").$type<StockState>().notNull().default("in"),
    qtyEstimate: integer("qty_estimate").notNull().default(0),
    lowThreshold: integer("low_threshold").notNull().default(3),
    aisle: text("aisle").notNull().default("A1"),
    shelf: text("shelf").notNull().default("1"),
    lastVerifiedAt: timestamp("last_verified_at", {
      withTimezone: true,
      mode: "date",
    }),
    lastVerifiedBy: text("last_verified_by"),
    inventorySource: text("inventory_source").notNull().default("manual"),
    isArchived: boolean("is_archived").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("store_products_store_product_idx").on(
      table.storeId,
      table.productId,
    ),
    index("store_products_store_idx").on(table.storeId),
  ],
);

export const inventoryEvents = pgTable(
  "inventory_events",
  {
    id: id(),
    storeProductId: text("store_product_id")
      .notNull()
      .references(() => storeProducts.id, { onDelete: "cascade" }),
    oldState: text("old_state").$type<StockState>(),
    newState: text("new_state").$type<StockState>().notNull(),
    oldQty: integer("old_qty"),
    newQty: integer("new_qty"),
    source: text("source").notNull().default("staff"),
    note: text("note"),
    actor: text("actor").notNull().default("Staff"),
    createdAt: createdAt(),
  },
  (table) => [index("inventory_events_item_idx").on(table.storeProductId)],
);

export const freshnessWalks = pgTable(
  "freshness_walks",
  {
    id: id(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    photoUrl: text("photo_url"),
    photoStatus: text("photo_status").$type<PhotoVerificationStatus>(),
    photoCapturedAt: timestamp("photo_captured_at", {
      withTimezone: true,
      mode: "date",
    }),
    photoCapturedByStaffId: text("photo_captured_by_staff_id"),
    photoCaptureSession: text("photo_capture_session"),
    photoCaptureMethod: text("photo_capture_method").$type<PhotoCaptureMethod>(),
    photoCapturedInSession: boolean("photo_captured_in_session"),
    photoVerifiedAt: timestamp("photo_verified_at", {
      withTimezone: true,
      mode: "date",
    }),
    photoVerifiedBy: text("photo_verified_by"),
    photoRejectionReason: text("photo_rejection_reason"),
    note: text("note"),
    checkedBy: text("checked_by").notNull().default("Store team"),
    checkedAt: timestamp("checked_at", {
      withTimezone: true,
      mode: "date",
    })
      .notNull()
      .$defaultFn(() => new Date()),
    createdAt: createdAt(),
  },
  (table) => [
    index("freshness_walks_category_idx").on(table.categoryId),
    index("freshness_walks_store_idx").on(table.storeId),
    index("freshness_walks_photo_status_idx").on(table.photoStatus),
  ],
);

export const batches = pgTable(
  "batches",
  {
    id: id(),
    storeProductId: text("store_product_id")
      .notNull()
      .references(() => storeProducts.id, { onDelete: "cascade" }),
    qty: integer("qty").notNull().default(0),
    receivedAt: timestamp("received_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    expiryAt: timestamp("expiry_at", { withTimezone: true, mode: "date" }),
    condition: text("condition").notNull().default("fresh"),
    ripeness: text("ripeness"),
    photoUrl: text("photo_url"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (table) => [index("batches_item_idx").on(table.storeProductId)],
);

export const orders = pgTable(
  "orders",
  {
    id: id(),
    publicId: text("public_id").notNull(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    mode: text("mode").$type<OrderMode>().notNull().default("pickup"),
    status: text("status").$type<OrderStatus>().notNull().default("placed"),
    pickupSlot: text("pickup_slot"),
    note: text("note"),
    subtotalPaise: integer("subtotal_paise").notNull().default(0),
    feePaise: integer("fee_paise").notNull().default(0),
    totalPaise: integer("total_paise").notNull().default(0),
    paymentStatus: text("payment_status").notNull().default("pending"),
    paymentConfirmedAt: timestamp("payment_confirmed_at", {
      withTimezone: true,
      mode: "date",
    }),
    paymentConfirmedBy: text("payment_confirmed_by"),
    pickedUpAt: timestamp("picked_up_at", {
      withTimezone: true,
      mode: "date",
    }),
    pickedUpBy: text("picked_up_by"),
    cancelReason: text("cancel_reason"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("orders_public_id_idx").on(table.publicId),
    index("orders_store_idx").on(table.storeId),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    storeProductId: text("store_product_id")
      .notNull()
      .references(() => storeProducts.id),
    name: text("name").notNull(),
    unitLabel: text("unit_label").notNull(),
    emoji: text("emoji").notNull().default("🛒"),
    quantity: integer("quantity").notNull(),
    unitPricePaise: integer("unit_price_paise").notNull(),
    lineTotalPaise: integer("line_total_paise").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").$type<OrderStatus>().notNull(),
    note: text("note"),
    actor: text("actor").notNull().default("Store team"),
    createdAt: createdAt(),
  },
  (table) => [index("order_events_order_idx").on(table.orderId)],
);

export const stockAudits = pgTable(
  "stock_audits",
  {
    id: id(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: text("status").notNull().default("open"),
    sampleSize: integer("sample_size").notNull().default(0),
    checkedCount: integer("checked_count").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    createdBy: text("created_by").notNull(),
    createdAt: createdAt(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "date",
    }),
  },
  (table) => [index("stock_audits_store_idx").on(table.storeId)],
);

export const stockAuditItems = pgTable(
  "stock_audit_items",
  {
    id: id(),
    auditId: text("audit_id")
      .notNull()
      .references(() => stockAudits.id, { onDelete: "cascade" }),
    storeProductId: text("store_product_id")
      .notNull()
      .references(() => storeProducts.id, { onDelete: "cascade" }),
    expectedState: text("expected_state").notNull(),
    observedState: text("observed_state"),
    isCorrect: boolean("is_correct"),
    note: text("note"),
    checkedBy: text("checked_by"),
    checkedAt: timestamp("checked_at", {
      withTimezone: true,
      mode: "date",
    }),
  },
  (table) => [index("stock_audit_items_audit_idx").on(table.auditId)],
);

export const supportRequests = pgTable(
  "support_requests",
  {
    id: id(),
    orgId: text("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    storeId: text("store_id").references(() => stores.id, {
      onDelete: "set null",
    }),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("open"),
    createdBy: text("created_by").notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("support_requests_org_idx").on(table.orgId),
    index("support_requests_status_idx").on(table.status),
  ],
);

export const staffRelations = relations(staff, ({ one }) => ({
  store: one(stores, { fields: [staff.storeId], references: [stores.id] }),
  authAccount: one(authAccounts, {
    fields: [staff.id],
    references: [authAccounts.staffId],
  }),
}));

export const authAccountsRelations = relations(authAccounts, ({ one, many }) => ({
  staff: one(staff, {
    fields: [authAccounts.staffId],
    references: [staff.id],
  }),
  org: one(orgs, { fields: [authAccounts.orgId], references: [orgs.id] }),
  store: one(stores, {
    fields: [authAccounts.storeId],
    references: [stores.id],
  }),
  sessions: many(authSessions),
}));

export const authSessionsRelations = relations(authSessions, ({ one }) => ({
  account: one(authAccounts, {
    fields: [authSessions.accountId],
    references: [authAccounts.id],
  }),
}));

export const storesRelations = relations(stores, ({ one, many }) => ({
  org: one(orgs, { fields: [stores.orgId], references: [orgs.id] }),
  products: many(storeProducts),
  staff: many(staff),
  authAccounts: many(authAccounts),
}));

export const orgsRelations = relations(orgs, ({ many }) => ({
  stores: many(stores),
  authAccounts: many(authAccounts),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  storeProducts: many(storeProducts),
}));

export const storeProductsRelations = relations(
  storeProducts,
  ({ one, many }) => ({
    store: one(stores, {
      fields: [storeProducts.storeId],
      references: [stores.id],
    }),
    product: one(products, {
      fields: [storeProducts.productId],
      references: [products.id],
    }),
    batches: many(batches),
  }),
);

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));

export type Store = typeof stores.$inferSelect;
export type StaffMember = typeof staff.$inferSelect;
export type AuthAccount = typeof authAccounts.$inferSelect;
export type AuthSession = typeof authSessions.$inferSelect;
export type AuthEvent = typeof authEvents.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type StoreProduct = typeof storeProducts.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type FreshnessWalk = typeof freshnessWalks.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type StockAudit = typeof stockAudits.$inferSelect;
export type StockAuditItem = typeof stockAuditItems.$inferSelect;
export type SupportRequest = typeof supportRequests.$inferSelect;
