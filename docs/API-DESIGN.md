# API design

The Next.js route handlers under `web/app/api/` are the application API. They use secure HTTP-only signed sessions and Prisma-backed PostgreSQL queries.

## Account routes

`POST /api/auth` accepts an `action` plus action-specific fields:

- `signup`: `{ action, email, password, fullName }`; creates an unverified account and sends a verification link.
- `login`: `{ action, email, password, rememberMe }`; starts a session only for a verified account.
- `forgot`: `{ action, email }`; sends a password-reset link when an account exists.
- `resend-verification`: `{ action, email }`; sends a fresh verification link when needed.
- `reset`: `{ action, token, password }`; consumes a valid reset token and updates the password.
- `logout`: clears the session cookie.

`GET /api/auth?token=...` consumes an email-verification token and redirects to the login page.

## Learning routes

- `GET /api/learner-overview`: returns the signed-in learner's dashboard summary, wallet, opt-in leaderboard, and studio state.
- `POST /api/learner-overview`: updates leaderboard visibility, records a studio completion, saves progress, or records activity.
- `POST /api/redeem-coupon`: validates and redeems a course coupon in a transaction.
- `GET /api/health`: reports application health.

The learner identity is always read from the signed session, never accepted from a request body. Enrollments and rewards are updated on the server. Responses do not disclose coupon validity details.

## Email configuration

Configure `RESEND_API_KEY`, a verified `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL`, and a private `AUTH_SECRET` in `.env`. Without email configuration, account creation cannot deliver verification messages and will return an error.
