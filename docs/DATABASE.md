# Database

Supabase hosts PostgreSQL. `prisma/schema.prisma` defines the application schema, and `npm run db:push` applies it and seeds the two published courses plus the default Learning Studio directory row. Prisma Studio is available with `npm run prisma:studio`.

Supabase Auth owns credentials, sessions, email verification, and password recovery. `supabase/auth_profile_trigger.sql` synchronizes Auth users into `profiles` and grants the signup coin reward; run it once in the Supabase SQL Editor after applying the Prisma schema.

## Stored data

- `profiles` stores learner identity, role, and leaderboard preference. Supabase Auth is the source of credentials and email verification status.
- `courses`, `course_modules`, `lessons`, and `course_resources` form course content metadata.
- `enrollments` is the source of truth for paid course access. The unique learner/course key prevents duplicate enrollment rows.
- `coupons` stores an uppercase-code SHA-256 hash; plaintext coupon codes are never stored. Redemption and attempt tables preserve usage and rate-limit records.
- `coin_wallets` and `coin_transactions` record balances and idempotent rewards.
- `learner_activity_stats`, `learner_studio_progress`, and `learner_studio_completions` store the learner dashboard state.
- `platform_registry` stores active same-origin platform choices.
- Order, payment attempt, webhook, and audit tables retain the payment-ready data model; payment processing is not enabled.

## Coupon redemption

`POST /api/redeem-coupon` requires a signed-in user and `{ "courseSlug": "cybersecurity", "code": "..." }`. It applies a per-user sliding-window limit, locks and validates the coupon, activates or creates the enrollment, records the redemption and audit event, and increments the count in one serializable transaction. Invalid codes return a generic response.

Legacy `password_hash` and `auth_tokens` schema fields may remain in existing databases but are no longer used by the app. When a legacy learner signs up with the same email and verifies it, the trigger links the existing profile and its progress to the Supabase Auth identity, then clears the old password hash.
