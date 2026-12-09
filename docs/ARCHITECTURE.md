# Architecture

The Next.js application uses Supabase PostgreSQL through Prisma and Supabase Auth for account credentials, sessions, email verification, and password recovery. The static learning studio remains in `app/dist/` and is served by the same Next.js app.

```text
Browser ──► Next.js pages and API routes ──► Prisma ──► Supabase PostgreSQL
    │
    └──► Supabase Auth (sessions and account email)
```

## Responsibilities

- Next.js server routes validate requests, derive identity from the Supabase Auth session, and enforce enrollment and admin checks.
- PostgreSQL stores accounts, courses, enrollments, coupons, rewards, and progress.
- Prisma schema at `prisma/schema.prisma` is the current database schema. Apply it with `npm run db:push`; `scripts/seed.mjs` seeds the initial courses and platform directory.
- Supabase Auth sends verification and password-reset emails. Its Auth user trigger creates the matching learner profile and signup reward.

## Security boundaries

- Supabase Auth stores credentials and manages session cookies. Do not expose a Supabase service-role key to browser code.
- Do not trust client-provided user IDs, roles, coin balances, or enrollment status. The server derives the current user and performs authorization against PostgreSQL.
- Coupon redemptions lock and validate the coupon in a database transaction, record redemption and audit entries, and enforce a per-user attempt limit.
- Do not expose `DATABASE_URL` or a Supabase service-role key to browser code. The Supabase anon/publishable key is intended for client use.

Add a link from `/admin/platforms` or through `platform_registry` / `NEXT_PUBLIC_PLATFORM_REGISTRY`. Same-origin routes can use this app's authenticated session. External HTTPS websites open as destinations and need their own authentication; they cannot read this app's session cookie.

Paid access remains enrollment based. Payment processing is not enabled; only verified server-side payment evidence may activate a paid enrollment.
