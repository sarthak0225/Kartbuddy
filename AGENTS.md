<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Kartbuddy — project guide for agents

Kartbuddy is a supermarket "verified stock + freshness" app. Shoppers see what staff
last checked on the shelf, then reserve a basket for pay-at-counter pickup.

This is an **existing, working project**. Continue it. Do not rebuild it, do not
replace the design system, and do not start a second project structure.

Status: pilot at FreshMart, Koramangala. Multi-tenant admin and platform portals are
built. Guest checkout only. No online payments.

---

## 1. Stack and how to run it

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 (`@theme` tokens in
  `src/app/globals.css`). No component library, no UI kit.
- Postgres via Supabase, Drizzle ORM (`drizzle-orm/node-postgres` + `pg` Pool).
- Supabase Storage for shelf photos (public `shelf-photos` bucket).
- Server Actions for all mutations. Zod for input schemas. `lucide-react` icons.
- Client cart in `localStorage` (`CartProvider`), JsBarcode for pickup barcodes,
  `qrcode` + JsBarcode for printable shelf labels, `@zxing/browser` for camera scans.

```bash
npm install
cp .env.example .env.local   # fill DATABASE_URL, AUTH_PIN_PEPPER, etc.
npm run db:setup             # migrate + RLS + seed (local only unless forced)
npm run dev                  # http://localhost:3000
npm run build                # production build
npx tsc --noEmit             # typecheck (currently fails — see §7)
```

Env var **names** used (values live only in `.env.local` / Vercel):
`DATABASE_URL`, `MIGRATION_DATABASE_URL`, `DATABASE_POOL_MAX`, `AUTH_PIN_PEPPER`,
`SESSION_TTL_HOURS`, `COOKIE_SECURE`, `DEMO_MODE`, `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `KARTBUDDY_*_PIN`.
Never print, commit, or paste their values.

Demo PINs (seed only): owner `1111`, manager `2222`, stock `3333`, picker `4444`,
super admin `9999`.

---

## 2. Layout

```
src/app/
  (shop)/            home, shop, shop/[slug], cart, checkout, order/[publicId]
  (staff)/staff/     dashboard, walk, walk/[categorySlug], orders, scan, scan/labels
  (admin)/admin/     overview, orders, catalog, inventory, verification, audits,
                     audit-log, alerts, team, settings, data
  (super-admin)/     platform: overview, organizations, stores, plans, usage,
                     health, support, audit
  api/               admin CSV export, legacy shelf-photo redirect
  login/             PIN sign-in
src/components/      cart, scanner, barcode/QR, badges, admin/super-admin forms and nav
src/db/              schema, queries, admin-queries, super-admin-queries, seed, secure
src/lib/             stock rules, order statuses, auth (session/roles/pin/rate-limit),
                     plans, storage, formatting, cart helpers
drizzle/             committed Postgres migrations + meta
data/                legacy SQLite files and uploads from before the Supabase port
                     (gitignored, unused — do not add new code that reads them)
```

---

## 3. Design system (do not change without approval)

Tokens in `src/app/globals.css`:

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#f5f2e9` | page background |
| `cream` | `#fdfbf5` | cards, surfaces |
| `ink` | `#16241c` | body text, dark nav |
| `muted` | `#68715f` | secondary text |
| `line` | `#e4dece` | borders |
| `forest` | `#14532d` | primary buttons, headings accent |
| `leaf` | `#237a45` | hover, icon accents, eyebrows |
| `lime` / `lime-soft` | `#d9f99d` / `#eefbc9` | highlight, badges, dark-mode accent |
| `amber` | `#f0b429` | attention |

- Fonts: **Fraunces** (display; `h1–h3`, `font-display`) + **Inter** (body), via
  `next/font/google`, variables `--font-fraunces` / `--font-inter`.
- Headings: tight tracking (`-0.02em`), large and semibold. Eyebrows: 10–11px,
  uppercase, bold, wide tracking, `text-leaf` or `text-cream/50`.
- Shapes: heavily rounded — `rounded-2xl/3xl/4xl` (custom `--radius-4xl: 2rem`),
  pill buttons (`rounded-full`).
- Shadows: `shadow-soft`, `shadow-lift` only. Borders are 1px `border-line`.
- Motion: `.rise` entrance (0.55s cubic-bezier), `.soft-pulse`, hover
  `-translate-y-0.5`, `transition-colors`. Keep motion subtle.
- Utilities: `.paper-dots` (dotted paper texture), `.no-scrollbar`, print rules
  (`@media print`, `.kb-print-hide`, `.kb-label*` for A4 label sheets).
- Status colors are semantic and fixed: in = emerald, low = amber, out = rose,
  stale = stone (`stockToneStyles` in `src/lib/stock.ts`); order statuses in
  `src/lib/order-status.ts`. Category tints in `categoryTints` (green, sky, amber,
  rose, sand, violet, slate, teal) — pick from this map, do not invent colors.
- Admin/staff shells: dark `bg-ink` sidebar (`AdminNav`) or top nav (`StaffNav`),
  `bg-[#f3f0e5]` workspace, max-w-6xl/7xl content. Mobile uses horizontal chips.
- Copy voice: plain, honest, no hype. "Check before you go", not "100% fresh".
  Freshness is evidence (who, when, photo), never a score.

---

## 4. Data and product rules

Tables (`src/db/schema.ts`): `orgs`, `stores`, `staff`, `auth_accounts`,
`auth_sessions`, `auth_events`, `categories`, `products`, `store_products`,
`inventory_events`, `freshness_walks`, `batches`, `orders`, `order_items`,
`order_events`, `stock_audits`, `stock_audit_items`, `support_requests`.
All tenant data is scoped by `store_id` (platform data by `org_id`).

Rules that the code depends on:

1. Stock confidence decays by category `ttlHours`. Past TTL, "in" becomes
   "check before you go". "Out" is always out. Never keep a green badge forever.
2. One shelf walk resets `lastVerifiedAt` for every product in that category.
   Never overwrite a physical count without a staff action.
3. Payment and handover are separate server-validated actions. Pickup completion
   is only possible through the scanner flow, after payment is recorded.
4. Every staff mutation writes an audit row (`inventory_events`, `order_events`,
   `freshness_walks`, `auth_events`) with actor name and server timestamp.
5. Checkout validates stock, archive state and price inside one transaction and
   rejects stale basket lines with a clear message.
6. Checkout is guest-only and pay-at-counter. No payment processor exists.

---

## 5. Auth and authorization

- Custom PIN auth (not Supabase Auth). `auth_accounts.pinHash` = scrypt + salt +
  `AUTH_PIN_PEPPER`. Sessions: random token in HttpOnly `kb_session` cookie,
  SHA-256 hash stored in `auth_sessions`, max 5 per account, TTL
  `SESSION_TTL_HOURS` (12h), revoked when the store is suspended.
- Login: PIN-only form at `/login`; rate limit 6 failures / 10 min per IP
  (in-memory, see issues); every attempt writes `auth_events`.
- Roles: `super_admin`, `owner`, `manager`, `stock_associate`, `picker`,
  `customer` (reserved, no accounts). Role sets and homes live in
  `src/lib/auth/roles.ts`.
- Guards are **per-layout/page and per-action** via `requireRole`,
  `requireStoreRole`, `requireSuperAdmin` in `src/lib/auth/session.ts`. There is
  no `middleware.ts`; every new page/action must call a guard itself.
- Always scope queries by `session.storeId` (or `orgId` for the platform portal).

---

## 6. Mobile and live photo rules (added with the mobile pass)

- Mobile navigation lives in the bottom thumb zone: `ShopBottomNav` (Home, Shop,
  How it works, Basket) and `StaffBottomNav` (role-filtered Home, Scan, Walks,
  Orders, Admin). Targets are at least 48×48px (`min-touch`). Desktop keeps the
  top/side navigation.
- Bottom bars use `pb-safe` / `pb-nav` utilities and `viewportFit: "cover"` so
  they clear the iOS home indicator. The basket bar sits above the shop nav
  (`bottom-[calc(3.75rem+env(safe-area-inset-bottom))]`). Leave room below page
  content (`pb-[calc(8rem+env(safe-area-inset-bottom))]` on the shop layout) and
  keep toasts above the bar, or they swallow taps meant for buttons underneath.
- Scanner speed rules (`scan-console.tsx`): prefer the native `BarcodeDetector`
  when present, keep ZXing format hints narrow, decode 720px frames every 120ms,
  and try an inverted frame only every fourth attempt. Scanning runs in a paused
  loop that keeps the camera stream open, so the next scan starts at once.
- Admin keeps full tables and controls at `md:` and up. Below `md:` the orders,
  catalogue and inventory pages render tappable summary cards instead of wide
  tables. Do not put desktop tables back on small screens.
- Shelf verification photos are **live-camera only** (`LiveShelfPhoto`):
  `getUserMedia` rear camera, canvas snapshot, in-browser JPEG compression.
  There is no gallery picker, drag-and-drop or paste path, and the component
  calls `preventDefault` on paste and drop. Do not add a file picker back.
- Each capture submits `photoCaptureSession`, `photoCaptureMethod=live_camera`,
  `photoCapturedInSession=true` and `photoCapturedAt`. The server drops any photo
  whose metadata is missing, stale (over 15 minutes) or not `live_camera`.
- New photos are `pending_verification`. Only `verified` photos are shown to
  shoppers (`customerPhotoUrl` in `src/lib/photo.ts`). Staff see status chips;
  admins review at `/admin/verification`.

## 7. What is complete

**Shopper** — home with live verification receipt; catalog with search, aisle and
stock filters; product page with freshness file and batch; persistent cart with
drawer, mobile bottom sheet, sticky bar, undo, cross-tab sync; guest checkout with
server validation; order tracking page with CODE128 pickup barcode and auto
refresh; open/closed state, maps and call links.

**Staff** — role-aware dashboard with stale-aisle alert and focus list; shelf walk
index sorted by staleness; per-category stock quick-set + walk log + photo;
pick/pack queue with status transitions; universal scanner (camera ZXing + manual)
for pickup/aisle/product codes with payment and handover split, duplicate
protection; printable aisle/product labels.

**Admin** — overview KPIs and 7-day chart; orders + detail with cancel/advance;
catalogue create/edit/archive; inventory with quick stock and event history;
verification; stock audits; audit log with filters; team roles and account
enable/disable; store settings; alerts; CSV import and export; support request form.

**Platform (super-admin)** — organisation and branch onboarding, subscription and
plan state, store suspend/reactivate, usage, store health, support queue, platform
audit. Plans are catalogue-only (`src/lib/plans.ts`); no billing provider.

**Infra** — Drizzle Postgres migrations, RLS lockdown script (`db:secure`), seed
with guard against non-local DBs, Supabase Storage uploads, CSV export API,
PWA manifest and icons.

---

## 8. Known issues and incomplete work

Severity: **P1** blocks a build/flow, **P2** wrong behavior, **P3** polish.

1. **Resolved — build passes.** `uploadShelfPhoto(file, meta)` now receives live
   capture metadata from the walk action. `npx tsc --noEmit` and
   `npm run build` both pass.
2. **Resolved — migration 0001 applied locally.** The photo verification columns
   exist in the local database. The SQL and meta snapshot are still uncommitted.
3. **Resolved — photo verification is built.** Walks save
   `pending_verification` captures with timestamp, staff id, capture session,
   method and in-session flag. Admins approve or reject with a reason at
   `/admin/verification`. Shoppers see only `verified` photos.
4. **P2 — store scoping bug.** Storefront and several staff pages call
   `getStore()` (`src/db/queries.ts`), which returns **the first active store with
   no ordering**. The staff dashboard, staff walk index and walk category page all
   use it instead of the session's store. Walk writes use `session.storeId`.
   Result: a signed-in user can read another branch's catalog/health, and the page
   they act on may not match the store that the action writes to. Local DB already
   has two active stores: `FreshMart` (54 products) and leftover
   `E2E Branch 943001` (0 products, 0 staff). Fix: pass `session.storeId`; give the
   storefront an explicit store slug/selection or order by `created_at`.
5. **P2 — upload failure is silent.** The client compresses captures to a 1600px
   JPEG and the server caps at 4 MB (`MAX_PHOTO_BYTES`). If Storage is down or
   the upload is rejected, the walk saves without a photo and shows no error.
   Add a returned action state so staff see the failure.
6. **P2 — login throttling is per-instance.** `src/lib/auth/rate-limit.ts` keeps a
   `Map` in module memory. On Vercel each instance has its own counter, so the
   limit is weaker than documented. Also PIN login scrypt-verifies **every active
   account sequentially** — O(accounts) cost per attempt; this will not scale past
   a few hundred accounts without an account selector or lookup key.
7. **P3 — legacy leftovers.** `data/kartbuddy.db*` and `data/uploads/` are
   pre-Supabase SQLite artifacts (gitignored, unused). `/api/uploads/[filename]`
   still redirects old flat filenames but the new uploader writes namespaced paths,
   so this route only serves old links.
8. **P3 — order privacy.** `/order/[publicId]` shows customer name, phone, basket
   and note to anyone with the code. Acceptable for the pilot, but add customer
   ownership when accounts arrive.
9. **P3 — no lint or test setup.** No ESLint config, no `lint` script, no tests,
   no CI. `tsc --noEmit` is the only automated check.
10. **P3 — demo data.** Demo accounts/PINs remain seeded unless replaced.
    `DEMO_MODE=false` only hides the login helper panel.

---

## 9. Not built (by design; do not start without approval)

- Customer accounts and phone OTP (guest checkout only; `customer` role reserved).
- Online payments (Razorpay/UPI), GST invoices, billing provider.
- WhatsApp/SMS/push notifications.
- Delivery and 3PL dispatch.
- POS sync beyond CSV import/export.
- Native apps.
- Supabase Auth, RLS policies per role (RLS is enabled for lockdown only; the app
  connects as the table owner and authorizes in code).

---

## 10. Conventions for future changes

- Continue existing patterns: Server Components read via `src/db/*-queries.ts`,
  mutations in `actions.ts` with `"use server"`, guard first, validate with Zod,
  scope by store, write an audit row, then `revalidatePath` for each affected page.
- Reuse `PageHeader`, `AdminStat`, `SectionCard`, `StatusPill` (`admin/admin-ui`),
  `StockBadge`, `OrderStatusChip`, `SubmitButton`, `Barcode`, `QrCode`. Do not add
  a UI dependency or a new color token for one screen.
- Keep server-only modules (`db`, `auth/session`, `storage`) out of client
  components. Client state stays in the existing providers.
- Migrations: change `schema.ts` → `npm run db:generate` → commit the SQL **and**
  `drizzle/meta` → `npm run db:migrate`. Never edit an applied migration; never
  run `db:seed` against production.
- Verify with `npx tsc --noEmit` after a change. A UI change must be looked at in a
  browser before it is called done.
- Do not change tokens, fonts, nav structure, or copy voice without approval.

---

## 11. Pending tasks (proposed order, needs approval)

1. Fix store scoping: staff pages use `session.storeId`; storefront resolves one
   explicit store; remove or deactivate the leftover active E2E branch.
2. Surface photo upload failures to staff (action state instead of silent null).
3. Harden auth: durable rate limit (DB/Redis) and an account identifier or
   partition so PIN verification does not scan all accounts.
4. Add a minimal lint + typecheck CI script; keep tests focused on stock rules,
   checkout validation, order state transitions, and photo review.
5. Commit the uncommitted `0001` migration, schema and storage changes with the
   feature work.
6. Product roadmap after approval: customer accounts + OTP, WhatsApp status
   notifications, delivery, POS connector.

---

## 12. Working agreement

Analysis was requested before any change. Application code and database records
must not be modified until the owner approves the findings and the task order in
§10. Documentation-only edits (this file) are allowed during the review.
