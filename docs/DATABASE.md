# Database

Docker Compose runs PostgreSQL; `prisma/schema.prisma` defines the application schema. `npm run db:push` creates or updates the schema and seeds the two published courses plus the default Learning Studio directory row. Prisma Studio is available with `npm run prisma:studio`.

## Stored data

- `profiles` stores learner identity, scrypt password hash, verification status, role, and leaderboard preference.
- `auth_tokens` stores only hashes of single-use email verification and password-reset tokens with expiration timestamps.
- `courses`, `course_modules`, `lessons`, and `course_resources` form course content metadata.
- `enrollments` is the source of truth for paid course access. The unique learner/course key prevents duplicate enrollment rows.
- `coupons` stores an uppercase-code SHA-256 hash; plaintext coupon codes are never stored. Redemption and attempt tables preserve usage and rate-limit records.
- `coin_wallets` and `coin_transactions` record balances and idempotent rewards.
- `learner_activity_stats`, `learner_studio_progress`, and `learner_studio_completions` store the learner dashboard state.
- `platform_registry` stores active same-origin platform choices.
- Order, payment attempt, webhook, and audit tables retain the payment-ready data model; payment processing is not enabled.

## Coupon redemption

`POST /api/redeem-coupon` requires a signed-in user and `{ "courseSlug": "cybersecurity", "code": "..." }`. It applies a per-user sliding-window limit, locks and validates the coupon, activates or creates the enrollment, records the redemption and audit event, and increments the count in one serializable transaction. Invalid codes return a generic response.

## Local database commands

- `npm run db:local:start` starts Postgres and retains its volume.
- `npm run db:push` applies schema and seed data.
- `npm run db:local:stop` stops the container without deleting its volume.
- `npm run db:reset` deletes the local volume, then reapplies schema and seed data.

Reset deletes local database contents. Do not use that command against a database containing data you need.
