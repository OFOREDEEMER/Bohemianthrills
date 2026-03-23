# Cursor Brief — Phase 12: Monetization (Stripe)
**Issued by:** Claude Code (sovereign build governor)  
**Date:** 2026-03-24  
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`  
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`  
**Prerequisite:** Phase 11 complete (monetization tables, `usage-limits`, billing/pricing UI shell, seed plans)

**Implementation notes:** See `docs/stripe.md` for Dashboard + Stripe CLI. Env vars in `.env.example`.

---

## What This Brief Covers

Connect **Stripe** so creators can **subscribe** to paid plans, **purchase credit packs** (one-time payments), and **manage billing** (cancel, update payment method) — while keeping **`subscription_plans` / `user_subscriptions` / `users.plan_id`** in sync with Stripe as the source of truth for payment state.

**What gets built:**
1. **Stripe SDK + env** — server-only secret key, webhook secret, publishable key for Checkout/Portal if needed  
2. **Stripe objects mapping** — `stripe_price_id` (and optionally `stripe_product_id`) on `subscription_plans` and `credit_packs`; `stripe_customer_id` + optional subscription ids on user/subscription rows  
3. **Checkout Sessions** — create session for **subscription** (recurring) and **payment** (credit pack one-time)  
4. **Webhook endpoint** — `POST /api/stripe/webhook` — verify signature, handle `checkout.session.completed`, `customer.subscription.*`, `invoice.paid` / `invoice.payment_failed` as needed  
5. **Sync logic** — update `user_subscriptions`, `users.plan_id`, `user_credits` (on credit purchase), idempotent processing via Stripe event id storage  
6. **Customer Portal** — link from Billing settings to Stripe Billing Portal session  
7. **Pricing / Billing UI** — replace “coming soon” with real **Subscribe** / **Buy credits** that redirect to Checkout (or embedded flow if you choose)

**Explicitly defer (post–Phase 12 unless marked optional):**
- Multi-currency beyond what Stripe config supports  
- Tax / Stripe Tax automation (optional stub only)  
- Usage-based billing (metered) — not required; daily limits remain app-enforced  
- Disputes/chargeback workflows  
- Android/iOS IAP — web only

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Webhooks are authoritative** for subscription state after checkout; do not trust client-only success redirects alone.  
- **Idempotency:** store processed Stripe `event.id` (or idempotency keys) to avoid double-granting credits or double-updating plans.  
- **Never expose** `STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET` to the client.  
- **Plan rows stay in DB** for limits/features; Stripe **Prices** map 1:1 to `subscription_plans` via stored price ids.  
- **Graceful degradation:** if webhook fails, admin can replay from Stripe Dashboard; log errors with enough context to reconcile.

---

## Schema Changes (Drizzle)

Add columns (names indicative — align with Drizzle camelCase / SQL snake_case conventions):

### `subscription_plans`
| Column | Type | Notes |
|--------|------|--------|
| `stripe_product_id` | text nullable | Stripe Product ID |
| `stripe_price_id` | text nullable unique | Recurring price ID for Checkout |

### `credit_packs`
| Column | Type | Notes |
|--------|------|--------|
| `stripe_price_id` | text nullable unique | One-time price ID |

### `users`
| Column | Type | Notes |
|--------|------|--------|
| `stripe_customer_id` | text nullable unique | Created on first checkout or lazily |

### `user_subscriptions`
| Column | Type | Notes |
|--------|------|--------|
| `stripe_subscription_id` | text nullable unique | Stripe Subscription id |
| `stripe_price_id` | text nullable | Price at time of subscription (optional audit) |

### New table: `stripe_events` (recommended)
| Column | Type | Notes |
|--------|------|--------|
| `id` | text PK | Stripe `event.id` |
| `type` | varchar | Event type |
| `processed_at` | timestamptz | When handled successfully |

Unique on `id` prevents double-processing.

Run `drizzle-kit generate` / `db:push` per project norms.

---

## Environment Variables

```bash
# Server-only
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Client-safe (only if needed for Stripe.js / Elements — Checkout redirect may not need it)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
```

Document in `.env.example` (no real secrets).

---

## Server Modules

### `src/lib/stripe/server.ts`
- `getStripe()` — singleton `Stripe` instance with API version pinned  
- `getOrCreateStripeCustomer(userId)` — lookup `users.stripe_customer_id` or create Customer with `metadata: { userId }`, persist id

### `src/lib/stripe/sync.ts`
- `applySubscriptionFromStripe(sub: Stripe.Subscription)` — map `status`, `current_period_*`, `cancel_at_period_end` → `user_subscriptions`; set `users.plan_id` from `subscription_plans` matched by `stripe_price_id`  
- `grantCreditsFromCheckout(session)` — on completed payment for credit pack, increment `user_credits.balance`

### `src/app/api/stripe/checkout/subscription/route.ts`
- `POST` — body: `{ priceKey: "studio" }` or `{ stripePriceId }` — auth required  
- Creates Checkout Session `mode: subscription`, `customer` or `customer_creation`, `success_url`, `cancel_url`, `metadata: { userId, planSlug }`

### `src/app/api/stripe/checkout/credits/route.ts`
- `POST` — body: `{ packSlug }` — auth required  
- `mode: payment`, line items from `credit_packs.stripe_price_id`

### `src/app/api/stripe/portal/route.ts`
- `POST` — auth required — `stripe.billingPortal.sessions.create({ customer, return_url })`, return URL

### `src/app/api/stripe/webhook/route.ts`
- Raw body required for signature verification (Next.js: `export const runtime` / disable body parser if needed — follow Stripe Next.js guide)  
- Verify `stripe.webhooks.constructEvent`  
- Switch on `event.type`; call sync helpers; insert into `stripe_events` on success  
- Return `200` quickly; heavy work should still complete or use queue (Phase 12: sync in request is OK for low volume)

**Critical events (minimum):**
- `checkout.session.completed` — link session to subscription or one-time payment; grant credits if credit pack  
- `customer.subscription.created` | `updated` | `deleted` — sync `user_subscriptions` + `users.plan_id`  
- `invoice.payment_failed` — optional: set status `past_due`, notify later

---

## UI Updates

- **`/settings/billing`:** **Manage subscription** → Portal; **Upgrade** → Checkout for studio plan  
- **`/pricing`:** Primary CTA **Subscribe** (signed in) or **Sign up** (guest); secondary **Buy credits** when pack has `stripe_price_id`  
- **`BillingPage`:** Show next renewal if Stripe subscription active (from DB mirror or cached fields)  
- **`UpgradePrompt`:** CTA can deep-link to Checkout API route instead of static pricing only

---

## Stripe Dashboard Setup (manual — document in README)

1. Create **Products** for Free (optional), Studio, and Credit Pack — or map existing Products to seeded plans  
2. Create **Prices** (recurring monthly for Studio; one-time for packs)  
3. Copy Price IDs into DB (`subscription_plans.stripe_price_id`, `credit_packs.stripe_price_id`) via SQL or admin seed update  
4. Add webhook endpoint URL (production + local Stripe CLI for dev): `https://<domain>/api/stripe/webhook`  
5. Select events listed above  

---

## File Checklist

**New / updated:**
- [x] `src/lib/stripe/server.ts`
- [x] `src/lib/stripe/sync.ts`
- [x] `src/lib/stripe/app-url.ts`
- [x] `src/app/api/stripe/checkout/subscription/route.ts`
- [x] `src/app/api/stripe/checkout/credits/route.ts`
- [x] `src/app/api/stripe/portal/route.ts`
- [x] `src/app/api/stripe/webhook/route.ts`
- [x] `src/lib/db/schema.ts` — new columns + `stripe_events` table
- [x] `src/components/billing/BillingPage.tsx` — real CTAs
- [x] `src/components/billing/BillingActions.tsx`
- [x] `src/app/(marketing)/pricing/page.tsx` — checkout actions
- [x] `.env.example` — Stripe keys documented
- [x] `docs/stripe.md` — Dashboard setup + local CLI

---

## Verification

1. Test mode: complete Checkout subscription → webhook fires → `user_subscriptions` + `users.plan_id` updated  
2. Cancel in Portal → webhook → status `canceled`, plan falls back to free or as designed  
3. **Credit pack** purchase → `user_credits.balance` increases exactly once (replay same event id → no double credit)  
4. No secret keys in client bundle (`npm run build` + grep)  
5. Invalid webhook signature returns **400** and does not mutate DB  

---

## What NOT to Build in Phase 12

- Full **email** receipts (optional link to Stripe-hosted invoice email only)  
- **Coupons** / promo UI (can add Stripe Promotion Codes later)  
- **Team** / multi-seat billing  
- **Marketplace** seller payouts (separate from creator subscription)  
- **Changing** `usage-limits` math — only **payment** + **sync**; limits remain as in Phase 11

---

## Notes for Phase 13+

- **Dunning** emails for failed payments  
- **Admin** dashboard to view subscriptions and grant credits  
- **Annual** pricing, **trials**, **proration** UI copy
