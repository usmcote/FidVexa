# FidVexa

AI office manager for solo tradespeople. Catches the work you lose while on a
job and runs your back office from your phone.

**Stack:** Next.js (App Router, TypeScript) running as a long-lived Node server
on Railway · Supabase (Postgres + Auth + Storage + RLS) · Stripe · Twilio ·
Anthropic (`claude-sonnet-4-6`) · Tailwind · installable PWA.

> **Core principle:** FidVexa never invents a price. Every dollar figure shown
> to a customer comes from the owner's price book or the owner's own input. No
> price on file → it books an estimate visit instead.

---

## Milestone status

- **M1 — App skeleton + schema + Stripe trial + auth ✅ (this milestone)**
- M2 — Onboarding (Google Places, Twilio provisioning, call forwarding)
- M3 — Capture loop (missed call → lead → 30s SMS → thread)
- M4 — AI intake + triage + booking slots
- M5 — Today / approvals / calendar / emergency priority + Maps
- M6 — Quotes, passive price-book learning, push, polish

## What's in M1

- Runs as a standard Node server (`next start`) — **not** serverless.
- `/api/health` health check (used by Railway) reporting per-integration config.
- Centralized, env-var-only config (`src/lib/env.ts`) — no hardcoded secrets.
- Supabase Auth (email/password) with route-protecting middleware.
- Full Postgres schema with **RLS keyed to `owner_id`** (`supabase/migrations`).
- Private Storage bucket (`lead-media`) for customer media.
- Stripe owner subscription: **$39/mo, 14-day trial** (checkout + webhook sync).
- Installable PWA (manifest + service worker).

## Repo structure

```
.
├── Procfile                 # web: npm run start
├── railway.json             # Railway build/start + healthcheck config
├── next.config.mjs          # output: "standalone" (Node server)
├── .env.example             # every env var the app reads
├── supabase/migrations/
│   ├── 0001_init.sql        # all tables + RLS
│   └── 0002_storage.sql     # private lead-media bucket
├── public/
│   ├── sw.js                # service worker (push lands in M6)
│   └── icons/               # PWA icons
└── src/
    ├── middleware.ts        # session refresh + route protection
    ├── lib/
    │   ├── env.ts           # central env access + integration status
    │   ├── stripe.ts        # Stripe client + trial checkout helpers
    │   └── supabase/        # browser / server (RLS) / admin (service role)
    ├── components/          # BottomNav, BillingCard, SW register
    └── app/
        ├── api/health/                  # health check
        ├── api/billing/checkout/        # start $39/mo + 14-day trial
        ├── api/webhooks/stripe/         # signature-verified subscription sync
        ├── auth/callback · auth/signout
        ├── login · onboarding · today · leads · calendar · settings
        └── legal/privacy · legal/terms
```

## Local development

```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run dev
```

Visit `http://localhost:3000`. The skeleton boots even with no integrations
configured; `/api/health` shows which ones are wired.

## Deploying to Railway

1. Create one **web service** from this repo (Nixpacks auto-detects Next.js).
2. Set the env vars from `.env.example` as Railway service variables.
3. Railway runs `npm run build` then `npm run start` (binds `$PORT`).
4. Health check path is `/api/health`.
5. Set `APP_URL` / `NEXT_PUBLIC_APP_URL` to the public Railway URL (used to build
   webhook URLs and auth redirects). Add that URL to Supabase Auth redirect
   allowlist (`<APP_URL>/auth/callback`).

## Database setup (Supabase)

Create a **dedicated** FidVexa Supabase project, then run the migrations in
order (Supabase SQL editor, or `supabase db push` with the CLI):

```
supabase/migrations/0001_init.sql
supabase/migrations/0002_storage.sql
```

All business tables enable RLS scoped to `owner_id = auth.uid()`. Trusted
server code (webhooks) uses `SUPABASE_SERVICE_ROLE_KEY`, which bypasses RLS.

## Stripe setup

- The trial/checkout works with no Price object configured (the plan is built
  inline at `$39/mo`). Optionally set `STRIPE_PRICE_ID` to a recurring Price.
- Add a webhook endpoint pointing at `<APP_URL>/api/webhooks/stripe` for
  `customer.subscription.*` and `checkout.session.completed`; put its signing
  secret in `STRIPE_WEBHOOK_SECRET`.

## Compliance note

SMS deliverability requires **A2P 10DLC registration** (carrier submission
handled separately). The messaging integration is built to send through the
registered campaign via `TWILIO_MESSAGING_SERVICE_SID`.
