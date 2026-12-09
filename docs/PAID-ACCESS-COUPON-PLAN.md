# Paid access and coupon flow

The checkout page is served at `/checkout`. It reads published course and enrollment data from Docker PostgreSQL through Prisma. Coupon input posts to `POST /api/redeem-coupon`; server code validates and atomically records coupon redemption and active enrollment. The browser never decides enrollment status.

The card and UPI forms are demos only. They must not activate paid access. Real payment support requires a payment provider and verified server-side webhook before an enrollment is activated.

## Local setup

Run `npm run db:local:start` and `npm run db:push`, then configure `AUTH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, and `EMAIL_FROM` in `.env`. Add test coupons to the `coupons` table with Prisma Studio. Store only the uppercase trimmed SHA-256 digest of a coupon code in `code_hash`; never store plaintext coupon codes.

## Coupon behavior

- Redemption requires a verified, signed-in account.
- The API enforces a per-user attempt limit and checks course publication, coupon activity, 100% discount, dates, and remaining uses.
- Coupon use, enrollment activation, redemption audit, and count updates commit in one serializable transaction.
- Existing active access is idempotent; revoked access cannot be restored by a coupon.
- Invalid coupons return a generic message.

The default database seed creates the published Cybersecurity and Data Engineering & MLOps courses and the Learning Studio directory entry. It does not seed a free coupon.
