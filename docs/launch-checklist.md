# Launch checklist (user-ready)

Use this before inviting real users or going to production.

## Required

- [ ] **`npm run build`** passes locally / in CI.
- [ ] **`DATABASE_URL`** points at the intended database; **`npm run db:push`** applied.
- [ ] **Auth**: sign up, sign in, sign out tested on the target domain (cookies / HTTPS).
- [ ] **Stripe** (if billing is on): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, Price IDs on `subscription_plans` / `credit_packs`, webhook URL in Stripe Dashboard. See `docs/stripe.md`.
- [ ] **`NEXT_PUBLIC_APP_URL`** set in production for correct Checkout / Portal return URLs (or rely on Vercel `VERCEL_URL`).

## Product copy / UX

- [ ] Password reset: email flow is **not** enabled yet — `/password-reset` explains this; plan support path for lockouts.
- [ ] Push notifications: web push is **disabled** in settings (copy reflects that).

## Optional polish

- [ ] Replace remaining ESLint `no-img-element` warnings with `next/image` where it makes sense.
- [ ] Error monitoring (e.g. Sentry) and uptime for API routes.
