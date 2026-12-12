# Kartbuddy

**Verified stock and freshness for your neighbourhood supermarket.** Kartbuddy shows shoppers what is actually on the shelf — checked by store staff, timestamped, and mapped to an aisle — then lets them reserve a basket for pickup.

The pilot runs at FreshMart, Koramangala. The codebase has since grown into a multi-tenant build with a shopper storefront, role-based staff and admin workspaces, a universal scanner, and a platform (super-admin) portal for onboarding organisations and branches.

---

## Stack

- **Next.js App Router + TypeScript + Tailwind CSS v4**
- **Supabase Postgres + Drizzle ORM** (node-postgres `pg` driver, transaction pooler in production)
- **Supabase Storage** for shelf-walk photos (public `shelf-photos` bucket)
- Route groups: `(shop)`, `(staff)`, `(admin)`, `(super-admin)`
- Server actions for checkout, stock updates, shelf walks, order transitions, scanner operations, and admin/platform mutations
- Client cart persisted in `localStorage` (`CartProvider`)
- Pickup barcodes rendered with JsBarcode (CODE128); product/aisle labels use QR codes

---

## Run it locally

Requirements: Node.js 20+ and a Postgres 15+ database (local Postgres or a Supabase project).

```bash
npm install
cp .env.example .env.local
```

Fill in at least these values in `.env.local`:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/kartbuddy
MIGRATION_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/kartbuddy
AUTH_PIN_PEPPER=<output of: openssl rand -hex 32>
```

Then create the schema and seed the pilot data:

```bash
npm run db:setup   # migrate + enable RLS + seed FreshMart, Koramangala
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`db:setup` is safe to re-run locally; `db:seed` resets the demo tables. Seeding a non-local database is refused unless `KARTBUDDY_SEED_FORCE=true` is set explicitly.

### Demo accounts

Open `/login` and enter a PIN. Demo accounts are seeded by `npm run db:seed`.

| Role | Name | PIN | Lands on |
| --- | --- | --- | --- |
| Store owner | Ravi Kumar | `1111` | `/admin` |
| Store manager | Meera Nair | `2222` | `/admin` |
| Stock associate | Arjun Rao | `3333` | `/staff/walk` |
| Order picker | Fatima Sheikh | `4444` | `/staff/orders` |
| Platform admin | Kartbuddy Platform | `9999` | `/super-admin` |

Set `DEMO_MODE=false` to hide the demo account panel on the sign-in screen. Override PINs with `KARTBUDDY_OWNER_PIN`, `KARTBUDDY_MANAGER_PIN`, `KARTBUDDY_STOCK_PIN`, `KARTBUDDY_PICKER_PIN`, and `KARTBUDDY_SUPER_ADMIN_PIN` **before seeding**, then reseed so the stored hashes match.

### Demo routes

| Route | What to see |
| --- | --- |
| `/` | Shopper home, live verification receipt, categories, freshness states |
| `/shop` | Catalog with search, aisle filters, stock filters |
| `/shop/tomatoes` | Product detail with freshness file and batch metadata |
| `/cart` → `/checkout` | Pickup basket and order placement |
| `/order/<pickup-code>` | Pickup tracking with a CODE128 pickup barcode |
| `/staff` | Staff dashboard: health, queue, aisle coverage |
| `/staff/walk` | Shelf walk index, stale aisles first |
| `/staff/walk/fruits-vegetables` | Quick stock updates + shelf photo walk |
| `/staff/orders` | Pick/pack queue, pickup barcodes, status transitions |
| `/staff/scan` | Camera + manual scanner for pickups, aisles, products |
| `/staff/scan/labels` | Printable aisle and product labels |
| `/admin` … `/admin/data` | Orders, catalogue, inventory, verification, audits, team, settings, alerts, CSV |
| `/super-admin` … | Organisations, branches, plans, usage, health, support, platform audit |

---

## Roles and access

- **`super_admin`** — platform portal only. Onboards organisations and branches, manages plans, suspension, usage, support, and platform audit.
- **`owner` / `manager`** — store admin and staff portals. Catalogue, inventory, verification, audits, team, settings, alerts, CSV, order operations, scanner.
- **`stock_associate`** — shelf walks and stock updates; read-only scanner access.
- **`picker`** — order queue and scanner; payment and handover controls remain server-validated.
- **`customer`** — reserved for future customer accounts. Checkout is currently guest-only.

Sessions are HttpOnly (`kb_session`), stored as SHA-256 token hashes, capped at 5 per account, and expire after `SESSION_TTL_HOURS` (12 by default). PINs are scrypt-hashed with `AUTH_PIN_PEPPER`. Login attempts are throttled to 6 failures per 10 minutes per client. Every staff action is attributed to an account and a server timestamp.

All store data is scoped to the signed-in store; platform queries are scoped to the organisation. Store suspension revokes staff sessions and hides storefront checkout.

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Pooled Postgres URL used by the app. Supabase transaction pooler (port `6543`) in production. |
| `MIGRATION_DATABASE_URL` | Migrations | Direct or session connection (port `5432`) used by `db:migrate` / `db:seed`. Falls back to `DATABASE_URL`. |
| `DATABASE_POOL_MAX` | No | Max pooled connections per serverless instance. Defaults to `5`. |
| `AUTH_PIN_PEPPER` | Yes | Secret appended to PINs before scrypt hashing. Must match the value used when seeding. |
| `SESSION_TTL_HOURS` | No | Session lifetime in hours. Defaults to `12`. |
| `COOKIE_SECURE` | Production | `true` on HTTPS, `false` for `http://localhost`. |
| `DEMO_MODE` | No | `false` hides the demo account panel from `/login`. |
| `SUPABASE_URL` | Photos | Supabase project URL. Falls back to `NEXT_PUBLIC_SUPABASE_URL`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Photos | Server-only service-role key used to upload shelf photos. |
| `SUPABASE_STORAGE_BUCKET` | No | Bucket name. Defaults to `shelf-photos`. |
| `KARTBUDDY_*_PIN` | No | Seed-time PIN overrides (owner, manager, stock, picker, super admin). |

Shelf photos are skipped with a warning when the Supabase storage variables are absent; every other flow works without Storage.

---

## Deploy to Vercel + Supabase

### 1. Create the Supabase project

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard). Use the region closest to the store (Mumbai / `ap-south-1` for the pilot).
2. In **Project Settings → Database → Connection string**, copy:
   - the **transaction pooler** URL (port `6543`) into `DATABASE_URL`;
   - the **session pooler** or direct URL (port `5432`) into `MIGRATION_DATABASE_URL`.
3. In **Project Settings → API**, copy the **service_role** key into `SUPABASE_SERVICE_ROLE_KEY` (server-side only — never expose it to the browser).
4. In **Storage**, create a public bucket named `shelf-photos`.

Both database URLs should include `?sslmode=require`. The app enables SSL automatically for non-local hosts.

### 2. Create the schema and seed

Run migrations from your machine against the Supabase database:

```bash
# Pooled URL (port 6543) for the app/seed, session URL (port 5432) for migrations.
export DATABASE_URL="postgresql://...:6543/postgres?sslmode=require"
export MIGRATION_DATABASE_URL="postgresql://...:5432/postgres?sslmode=require"
export AUTH_PIN_PEPPER="$(openssl rand -hex 32)"
npm run db:migrate
npm run db:secure   # enables RLS on all public tables
KARTBUDDY_SEED_FORCE=true npm run db:seed
```

`db:secure` locks down the Supabase Data API (anon/authenticated) without affecting the app, which connects as the table owner. Keep the generated pepper for Vercel — the same value must be present at runtime or every PIN will fail.

`db:seed` replaces demo data and refuses to run against a non-local database unless `KARTBUDDY_SEED_FORCE=true`. For a fresh project this is expected; do not run it against a database with real orders.

### 3. Configure Vercel

1. Import the GitHub repository in Vercel. The project is connected to `sarthak0225/Kartbuddy` (production branch `main`) and served at `kartbuddy1.vercel.app`, so every push to `main` deploys automatically.
2. Add the environment variables above for **Production** and **Preview**:
   - `DATABASE_URL` (pooled, port `6543`)
   - `AUTH_PIN_PEPPER`
   - `SESSION_TTL_HOURS=12`
   - `COOKIE_SECURE=true`
   - `DEMO_MODE=false`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET=shelf-photos`
3. Deploy. Vercel builds with `npm run build`; migrations are intentionally **not** run during the build.
4. Open `https://kartbuddy1.vercel.app` and verify `/`, `/shop`, `/login`, checkout, the scanner, and `/super-admin/health`.

### Useful scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run db:generate # generate a Drizzle migration from schema changes
npm run db:migrate  # apply committed migrations
npm run db:secure   # enable RLS on public tables (Supabase)
npm run db:seed     # reset + reseed demo data
npm run db:setup    # migrate + secure + seed
```

---

## Product rules that matter

1. **Stock confidence decays.** Fresh categories are trusted for 8–12 hours, dairy/bakery for 24, packaged goods for 72–96. After the window, the shopper sees “Check before you go,” not a green badge.
2. **Out of stock is always out.** Low stock stays honest for its window. Orders never overwrite a physical count without a staff action.
3. **Freshness is evidence, not a score.** Show arrival time, batch condition, ripeness, verifier, and timestamp. No “100% fresh” claims.
4. **One photo per category walk, not per SKU.** Staff confirm the aisle, flag exceptions (in/low/out), and optionally attach a shelf photo.
5. **Pilot checkout is pay-at-counter.** No online payments are collected yet; recourse happens before payment.
6. **Payment and handover are separate.** The scanner verifies the pickup barcode, records payment, then completes the handover — each as its own server-validated action.
7. **Every staff action is logged** with a name and server timestamp (`inventory_events`, `freshness_walks`, `order_events`).

---

## What is built

**Shopper**
- Verified stock and freshness states with decay windows.
- Search, aisle filters, stock filters, product freshness files.
- Persistent cart with quantity steppers, header drawer, mobile bottom sheet, sticky basket bar, removal undo, live subtotal, and cross-tab sync.
- Guest checkout with server-side stock/quantity validation; pickup order tracking with a CODE128 barcode.

**Staff**
- Role-aware dashboard, shelf walks with photos, pick/pack queue.
- Universal scanner at `/staff/scan`: camera (ZXing) plus manual entry for pickup barcodes, aisle labels, and EAN-13/EAN-8/UPC product barcodes.
- Pickup IDs (`KB-XXXXXX`) work with or without the `KB-PICKUP:` prefix; camera decoding covers CODE128, EAN, and UPC.
- Duplicate payment/handover prevention and printable aisle/product labels.

**Admin**
- Overview, orders, catalogue, inventory, verification, audits, audit log, team, settings, alerts, CSV import/export.

**Platform (super-admin)**
- Organisation and branch onboarding, suspension/reactivation, plan catalogue, subscription state, usage, store health, support requests, and platform audit. Plans (`pilot`, `starter`, `growth`, `enterprise`) are catalogue-driven; no payment processor is connected.

---

## Architecture

```
src/
  app/
    (shop)/         home, shop, product, cart, checkout, order
    (staff)/staff/  dashboard, shelf walks, orders, scanner, labels
    (admin)/admin/  store back office
    (super-admin)/  platform portal
    api/            CSV export, shelf-photo redirect
  components/       cart, scanner, barcode/QR, badges, controls
  db/               schema, seed, queries
  lib/              stock rules, order statuses, auth, storage, plans, formatting
drizzle/            committed Postgres migrations
```

Shelf photos upload server-side to Supabase Storage through `src/lib/storage.ts`; the database stores the public URL. `/api/uploads/[filename]` redirects legacy filenames to Storage.

---

## Deliberately not built yet

- Customer accounts and phone OTP (checkout is guest-only; `customer` role is reserved)
- Real payments (Razorpay/UPI), GST invoicing, and billing-provider integration
- WhatsApp/SMS/push notifications
- Delivery (3PL dispatch, photo approval before dispatch)
- POS sync beyond CSV import/export
- Native apps

These are sequenced after the pilot validates stock accuracy and pickup retention.

---

## Next steps

1. Add phone OTP + customer accounts, then link orders to a customer identity.
2. Wire WhatsApp templates for order accepted / ready / pickup reminder.
3. Add the pre-dispatch freshness snap and substitution preferences.
4. Add a POS inventory connector + reconciliation reporting.
5. Run a 6-week pilot: weekly 50-SKU audit, target ≥90% stock accuracy and <2% freshness complaints.
