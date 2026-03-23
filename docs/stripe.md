# Stripe setup (Phase 12)

## Environment

Copy `.env.example` and set:

| Variable | Purpose |
|----------|---------|
| `STRIPE_SECRET_KEY` | Server SDK — Checkout, Portal, API calls |
| `STRIPE_WEBHOOK_SECRET` | Verifies `POST /api/stripe/webhook` signatures |
| `NEXT_PUBLIC_APP_URL` | Optional; base URL for Checkout success/cancel and Portal return (falls back to request host / Vercel URL) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional; only if you add Stripe.js on the client |

## Dashboard

1. **Products & Prices** — Create a recurring monthly Price for your paid plan (e.g. Signal) and a one-time Price for each credit pack.
2. **Map Price IDs in the database** — Update `subscription_plans.stripe_price_id` and `credit_packs.stripe_price_id` to match Stripe (SQL, migration, or a one-off script).
3. **Customer portal** — Enable the Billing Portal in Stripe Dashboard (settings) so `/api/stripe/portal` works.
4. **Webhooks** — Add endpoint `https://<your-domain>/api/stripe/webhook` and select at least:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`  
   Copy the **Signing secret** into `STRIPE_WEBHOOK_SECRET`.

## Local development

Use the [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

The CLI prints a webhook signing secret — use it as `STRIPE_WEBHOOK_SECRET` for local testing.

## Verification

- Complete a test Checkout subscription → webhook updates `user_subscriptions` and `users.plan_id`.
- Open Billing Portal → cancel → webhook sets status and falls back to the free plan when appropriate.
- Buy a credit pack → `user_credits.balance` increases once (replay same event id → no duplicate credit).
