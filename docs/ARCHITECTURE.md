# Architecture

The Next.js application uses Docker Compose PostgreSQL through Prisma. The app owns accounts, session cookies, email verification, password recovery, learner progress, rewards, coupon redemption, and the platform directory. Resend delivers verification and recovery messages. The static learning studio remains in `app/dist/` and is served by the same Next.js app.

```text
Browser ──► Next.js pages and API routes ──► Prisma ──► Docker PostgreSQL
                            │
                            └──► Resend email API
```

## Responsibilities

- Next.js server routes validate requests, derive identity from a signed HTTP-only session, and enforce enrollment and admin checks.
- PostgreSQL stores accounts, courses, enrollments, coupons, rewards, and progress.
- Prisma schema at `prisma/schema.prisma` is the current database schema. Apply it with `npm run db:push`; `scripts/seed.mjs` seeds the initial courses and platform directory.
- Resend sends one-time email verification and password-reset links. `RESEND_API_KEY` and a verified `EMAIL_FROM` are required for delivery.
- Docker Compose runs local PostgreSQL with a persistent named volume.

## Security boundaries

- Passwords are stored as scrypt hashes. `AUTH_SECRET` signs session cookies and must be a private random value of at least 32 characters.
- Auth tokens are random, stored as SHA-256 hashes, expire, and are single use.
- Do not trust client-provided user IDs, roles, coin balances, or enrollment status. The server derives the current user and performs authorization against PostgreSQL.
- Coupon redemptions lock and validate the coupon in a database transaction, record redemption and audit entries, and enforce a per-user attempt limit.
- Do not expose `DATABASE_URL`, `AUTH_SECRET`, or `RESEND_API_KEY` to browser code.

## Local operations

- `npm run db:local:start` starts Postgres.
- `npm run db:push` applies the Prisma schema and seeds default course/platform rows.
- `npm run db:local:stop` stops Postgres while preserving its volume.
- `npm run db:reset` removes the local volume and creates an empty database before applying schema and seed data.

Adding another platform requires deploying its route on the same origin and adding a row to `platform_registry` or an entry to `NEXT_PUBLIC_PLATFORM_REGISTRY`. A separate hostname needs an explicit SSO handoff because it cannot read this app's session cookie.

Paid access remains enrollment based. Payment processing is not enabled; only verified server-side payment evidence may activate a paid enrollment.
