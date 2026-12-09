# API design

The Next.js route handlers under `web/app/api/` are the application API. They use Supabase Auth sessions and Prisma-backed PostgreSQL queries.

## Account routes

The browser Supabase client handles signup, login, verification resend, password recovery, and password updates. `GET /auth/callback` exchanges the Supabase one-time code for a session and redirects to the same-origin path provided in `next`. `GET` or `POST /auth/signout` signs out and clears the session.

## Learning routes

- `GET /api/learner-overview`: returns the signed-in learner's dashboard summary, wallet, opt-in leaderboard, and studio state.
- `POST /api/learner-overview`: updates leaderboard visibility, records a studio completion, saves progress, or records activity.
- `POST /api/redeem-coupon`: validates and redeems a course coupon in a transaction.
- `GET /api/health`: reports application health.

The learner identity is always read from the signed session, never accepted from a request body. Enrollments and rewards are updated on the server. Responses do not disclose coupon validity details.

## Auth configuration

Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Render web service, and allow its `/auth/callback` URL in Supabase Auth URL settings. Verification and recovery email delivery is configured in Supabase Auth.
