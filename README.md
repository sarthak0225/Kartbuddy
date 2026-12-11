# Kartbuddy

**Verified stock and freshness for your neighbourhood supermarket.** Kartbuddy shows shoppers what is actually on the shelf — checked by store staff, timestamped, and mapped to an aisle — then lets them reserve a basket for pickup.

This repository is the pilot build: one store, one city, a shopper PWA, a staff workspace, and an admin overview.

---

## Run it locally

```bash
npm install
npm run db:setup   # create SQLite schema + seed FreshMart, Koramangala
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The demo database lives at `data/kartbuddy.db` (SQLite via better-sqlite3). It is deliberately local-first for the pilot; the schema is written to port to Postgres/Supabase.

### Demo routes

| Route | What to see |
| --- | --- |
| `/` | Shopper home, live verification receipt, categories, freshness states |
| `/shop` | Catalog with search, aisle filters, stock filters |
| `/shop/tomatoes` | Product detail with freshness file and batch metadata |
| `/cart` → `/checkout` | Pickup basket and order placement |
| `/order/KB-8F2K1A` | Seeded pickup order tracking |
| `/staff` | Staff dashboard: health, queue, aisle coverage |
| `/staff/walk` | Shelf walk index, stale aisles first |
| `/staff/walk/fruits-vegetables` | Quick stock updates + shelf photo walk |
| `/staff/orders` | Pick/pack queue and status transitions |
| `/admin` | Verification health, low stock, integrations, recent orders |

There is **no authentication yet**. Do not expose `/staff` or `/admin` publicly.

---

## Product rules that matter

1. **Stock confidence decays.** Fresh categories are trusted for 8–12 hours, dairy/bakery for 24, packaged goods for 72–96. After the window, the shopper sees “Check before you go,” not a green badge.
2. **Out of stock is always out.** Low stock stays honest for its window. Orders never overwrite a physical count without a staff action.
3. **Freshness is evidence, not a score.** Show arrival time, batch condition, ripeness, verifier, and timestamp. No “100% fresh” claims.
4. **One photo per category walk, not per SKU.** Staff confirm the aisle, flag exceptions (in/low/out), and optionally attach a shelf photo.
5. **Pilot checkout is pay-at-counter.** No online payments are collected yet; recourse happens before payment.
6. **Every staff action is logged** with a name and server timestamp (`inventory_events`, `freshness_walks`, `order_events`).

---

## Architecture

- **Next.js App Router + TypeScript + Tailwind CSS v4**
- **SQLite + Drizzle ORM** (`src/db/schema.ts`, `src/db/queries.ts`)
- Route groups: `(shop)`, `(staff)`, `(admin)`
- Server actions for stock updates, shelf walks, and order transitions
- Client cart persisted in `localStorage` (`CartProvider`)
- Uploaded shelf photos stored in `data/uploads` and served by `/api/uploads/[filename]` (swap for S3/R2 in production)

```
src/
  app/
    (shop)/        home, shop, product, cart, checkout, order
    (staff)/staff/ dashboard, shelf walks, order queue
    (admin)/admin/ verification + ops overview
  components/      cart, stock badges, product cards, staff controls
  db/              schema, seed, queries
  lib/             stock-confidence rules, order statuses, formatting
```

### Useful scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run db:push    # push schema changes
npm run db:seed    # reset + reseed demo data
npm run db:setup   # both
```

---

## What is deliberately not built yet

- Phone OTP auth and role enforcement
- Real payments (Razorpay/UPI) and GST invoicing
- WhatsApp/SMS notifications and web push
- Delivery (3PL dispatch, photo approval before dispatch)
- POS/CSV inventory sync
- Multi-store onboarding, marketplace payouts
- Native apps

These are sequenced in the pilot plan: validate stock accuracy and pickup retention before adding delivery or POS integration.

---

## Next steps

1. Add phone OTP + staff roles (`owner`, `manager`, `picker`, `stock_associate`).
2. Wire WhatsApp templates for order accepted / ready / pickup reminder.
3. Add the pre-dispatch freshness snap and substitution preferences.
4. Add CSV inventory import + reconciliation reporting for the store’s POS.
5. Run a 6-week pilot: weekly 50-SKU audit, target ≥90% stock accuracy and <2% freshness complaints.
# Kartbuddy
# Kartbuddy
