# NxGenVarsity platform

The Next.js app in `web/` uses a Dockerized PostgreSQL database through Prisma. Email/password accounts, email verification, password recovery, the learner dashboard, progress tracking, coin rewards, and the platform directory are managed by this app. Verification and recovery messages are sent through Resend.

## Local setup

1. Copy `.env.example` to `.env`. Set a private `AUTH_SECRET` of at least 32 characters. Set `RESEND_API_KEY` and a verified `EMAIL_FROM` to deliver verification and password reset messages.
2. Start Docker Desktop, then run `npm run db:local:start`.
3. Run `npm run db:push` to create/update tables in the local database.
4. Run `npm run dev` and open [http://localhost:3000/login](http://localhost:3000/login).

`npm run db:local:stop` stops Postgres and keeps its volume. `npm run db:reset` deletes that volume and recreates an empty database.

Email verification is required before sign-in. If email delivery is not configured, registration returns an actionable setup error. To add platform choices, set `NEXT_PUBLIC_PLATFORM_REGISTRY` to a JSON array of `{ "id", "name", "description", "href" }` entries. Paths must be same-origin routes served by this app. The database `platform_registry` table is the runtime source once populated.

Keep `.env` private; it is ignored by Git. Password hashes use Node's scrypt and account tokens are single use and expire.

## Repository layout

- `web/` - Next.js application, authentication, APIs, and learner dashboard
- `prisma/` - PostgreSQL schema used by Prisma
- `app/dist/` - browser-ready learning studio content
- `source/` - Data Engineering and MLOps course source material
