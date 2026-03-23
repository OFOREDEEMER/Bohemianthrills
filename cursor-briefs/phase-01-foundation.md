# Phase 01 — Foundation (reference)

Implementation lives in the repo. Use this checklist for Step 16 sign-off.

## Verification (manual)

1. **PostgreSQL**: `DATABASE_URL` in `.env.local` matches local Docker Postgres; `npm run db:push` succeeds.
2. **Auth**: Sign up and sign in redirect to `/signal` (not `/feed`).
3. **Signal**: `/signal` shows the feed; `/feed` redirects to `/signal`.
4. **Studio**: `/studio` loads; `/studio/compose` loads; `/compose` redirects to `/studio/compose`.
5. **Mode toggle**: Signal ↔ Studio switcher appears in Signal and Studio headers; links resolve.
6. **Layouts**: Root layout is fonts + metadata + `body` children only; marketing pages use `(marketing)` shell; Signal/Studio use their headers and footers as built.
