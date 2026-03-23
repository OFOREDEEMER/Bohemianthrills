# Cursor Brief — Phase 11: Monetization (Infrastructure) — **IMPLEMENTED**

**Date:** 2026-03-23  
**Codebase:** `app/`

## Summary

- **Schema:** `subscription_plans`, `user_subscriptions`, `credit_packs`, `user_credits`, `daily_usage`; `users.plan_id`.
- **Logic:** `src/lib/usage-metrics.ts`, `src/lib/usage-limits.ts` (effective plan, daily limits, credits, usage rows).
- **UI:** `/settings/billing`, `/pricing`, `BillingPage`, `UpgradePrompt`; nav links in Settings hub, Studio nav, marketing header.
- **Publish:** Daily post limit enforced for **published** signals (not scheduled drafts).
- **Seed:** `npm run db:seed:monetization` (requires DB + `npx tsx`).
- **No Stripe** in this phase.

## Local setup

1. Apply schema: `npm run db:push` (or run SQL migrations if you use `drizzle-kit migrate`).
2. Seed plans: `npm run db:seed:monetization` (requires `DATABASE_URL`).

## Migration note

`drizzle-kit generate` produced a **baseline** `0000_phase11_monetization.sql` if no prior migrations existed. Existing deployments should prefer **`db:push`** against a live DB or maintain a proper migration history.
