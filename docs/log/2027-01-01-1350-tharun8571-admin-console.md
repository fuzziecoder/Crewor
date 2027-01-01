# Task Log — Live Admin Console, Blog CMS & Supabase Free-Tier Optimization

- **Date:** 2027-01-01 13:50 IST
- **Author:** `@tharun8571`
- **Area:** Admin Console, Live Blogs on `/welcome`, Official Crewor Events, Free-Tier Usage Audit

## Prompt Summary
Build a full Supabase-backed Admin Console (zero mock data, Crewor Aurora theme) to accept/reject organisers, upload live blog posts displayed on `/welcome`, create Crewor Official events, list/count organisers & users, edit/delete any organiser event, and audit overall code for Supabase Free Tier efficiency.

## What Changed
- Added migration `supabase/migrations/202701010001_admin_console_and_blogs.sql`: creates `public.blog_posts` with RLS + starter seed rows, adds `organisations.is_official`, and adds platform-admin RLS policies on `organisations`, `events`, and `audit_log`.
- Added generic `uploadImageToCloudinary` in `src/lib/cloudinary/server.ts` so blog cover photos are converted to `.webp` on Cloudinary (zero Supabase Storage bytes used).
- Added strictly admin-gated API routes (`401`/`403` checked server-side via `getAppSession()`):
  - `src/app/api/admin/overview/route.ts` (uses `head: true` exact counts + bounded `limit(50)` lists)
  - `src/app/api/admin/organisations/[id]/route.ts` (Accept/Verify, Reject/Suspend, Reset pending + audit log)
  - `src/app/api/admin/events/route.ts` (Create Crewor Official events)
  - `src/app/api/admin/events/[id]/route.ts` (Edit/Delete any organiser event + audit log + `revalidatePath`)
  - `src/app/api/admin/blogs/route.ts`, `src/app/api/admin/blogs/[id]/route.ts`, `src/app/api/admin/blogs/cover/route.ts` (live blog CRUD + Cloudinary cover upload/cleanup + `revalidatePath("/welcome")`)
- Rebuilt `src/components/admin/admin-console-client.tsx` in the Crewor Aurora theme (no mock data, mobile-responsive).
- Wired live Supabase blogs (with 5-min ISR `revalidate = 300`) into `src/app/welcome/page.tsx`, `src/components/welcome/welcome-sections-10-13.tsx`, `src/app/blog/page.tsx`, and `src/app/blog/[slug]/page.tsx`.
- Supabase Free Tier optimizations:
  - Replaced `.select("*")` in `src/lib/auth/guards.ts` with explicit columns.
  - Added `.limit(50)` and `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` in `src/app/api/events/route.ts`.
  - Debounced Realtime listener (3s) and dropped redundant `positions` subscription in `src/lib/hooks/use-live-events.ts`.
  - Added `tests/unit/admin-blog.test.ts`.

## Tests & Verification
- `npm run typecheck` — passed (0 errors)
- `npm run lint` — passed (0 errors, 1 pre-existing warning in `src/components/ui/city-select.tsx`)
- `npm test` — passed (10 test files, 52/52 tests)
- `npm run build` — passed (66/66 routes compiled cleanly after clearing stale `.next` cache)
- `npm run build:docs` — regenerated docs cleanly

## What Is Left / Next Step
- Run `supabase/migrations/202701010001_admin_console_and_blogs.sql` in the Supabase SQL Editor.
- Consider renaming `202612310004_worker_profile_cards.sql` prefix before automated CLI migrations since `202612310004_enable_realtime_events.sql` shares that prefix.
