# NxGenVarsity platform

The Next.js app in `web/` uses Supabase Postgres through Prisma and Supabase Auth for email/password sign-in, email verification, and password recovery. Supabase Auth sends account emails; the app does not require Resend.

## Supabase and Render setup

1. Create a Supabase project. Add its Postgres connection strings to the Render web service as `DATABASE_URL` (session pooler) and `DIRECT_URL` (direct connection).
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from **Supabase > Project Settings > API** to Render. These public values are needed at build time too.
3. Add `NEXT_PUBLIC_SITE_URL` with the deployed Render URL. In **Supabase > Authentication > URL Configuration**, set the Site URL to that URL and add `<render-url>/auth/callback` to the allowed redirect URLs.
4. Run `supabase/setup.sql` once in the Supabase SQL Editor. It creates the Prisma tables, seeds the course catalog, and installs the Auth profile trigger. This avoids needing a paid Render Shell for first-time setup.
5. Set Render's build command to `npm install && npx prisma generate && npm run build`, and its start command to `npm run start`.
6. To enable the website-link manager, promote your verified account once in Supabase SQL Editor with `UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';`. Then open **Account → Manage platform links**, enter a heading and an HTTPS URL, and save. The link appears on `/platforms` immediately. External sites open as destinations but do not automatically share this app's login.

Configure Supabase Auth's email templates and SMTP settings in the Supabase dashboard. The default email service may have sending limits; use custom SMTP in Supabase when needed. Existing users from the previous custom auth system must create a Supabase Auth account with the same email and verify it; their learner profile and progress are linked after verification, but their old password cannot be imported. To add platform choices through configuration, set `NEXT_PUBLIC_PLATFORM_REGISTRY` to a JSON array of `{ "id", "name", "description", "href" }` entries. Destinations can be same-origin paths or HTTPS websites. The database `platform_registry` table is the runtime source once populated.

## Repository layout

- `web/` - Next.js application, Supabase Auth integration, APIs, and learner dashboard
- `prisma/` - PostgreSQL schema used by Prisma
- `supabase/` - SQL setup for syncing Auth users with learner profiles
- `app/dist/` - browser-ready learning studio content
- `source/` - Data Engineering and MLOps course source material
