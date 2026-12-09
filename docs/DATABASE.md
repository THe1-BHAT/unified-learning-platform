# Database

Supabase hosts PostgreSQL. `prisma/schema.prisma` defines the application schema, and `npm run db:push` applies it and seeds the two published courses plus the default Learning Studio directory row. Prisma Studio is available with `npm run prisma:studio`.

Supabase Auth owns credentials, sessions, email verification, and password recovery. Run `supabase/setup.sql` once in Supabase SQL Editor on a new project. It creates the Prisma schema, seeds the initial catalog, and installs the Auth profile trigger that grants the signup coin reward. For later schema changes, use `npm run db:push` with the configured database connection.

Admins can add platform links from `/admin/platforms`. Grant access by setting the verified profile's `role` to `admin` in Supabase. New entries are saved to `platform_registry` and show up immediately on `/platforms`.

## Stored data

- `profiles` stores learner identity, role, and leaderboard preference. Supabase Auth is the source of credentials and email verification status.
- `courses`, `course_modules`, `lessons`, and `course_resources` form course content metadata.
- `enrollments` is the source of truth for paid course access. The unique learner/course key prevents duplicate enrollment rows.
- `coupons` stores an uppercase-code SHA-256 hash; plaintext coupon codes are never stored. Redemption and attempt tables preserve usage and rate-limit records.
- `coin_wallets` and `coin_transactions` record balances and idempotent rewards.
- `learner_activity_stats`, `learner_studio_progress`, and `learner_studio_completions` store the learner dashboard state.
- `platform_registry` stores active platform links, which can point to same-origin routes or HTTPS websites.
- Order, payment attempt, webhook, and audit tables retain the payment-ready data model; payment processing is not enabled.

## Coupon redemption

`POST /api/redeem-coupon` requires a signed-in user and `{ "courseSlug": "cybersecurity", "code": "..." }`. It applies a per-user sliding-window limit, locks and validates the coupon, activates or creates the enrollment, records the redemption and audit event, and increments the count in one serializable transaction. Invalid codes return a generic response.

Legacy `password_hash` and `auth_tokens` schema fields may remain in existing databases but are no longer used by the app. When a legacy learner signs up with the same email and verifies it, the trigger links the existing profile and its progress to the Supabase Auth identity, then clears the old password hash.
