# Task Log — Worker Profile Card (Option A: Aurora Light) + Cloudinary WebP

- **Date:** 2026-12-31 16:48 IST
- **Author:** `@tharun8571`
- **Area:** Worker Profile Card, Cloudinary WebP Upload, Privacy-Safe Contact Reveal

## Prompt Summary
User requested a worker/volunteer profile card modeled after their reference layout using Crewor's exact login page theme (Option A: Aurora Light), editable in `/profile` with `.webp` photo storage in Cloudinary (URL saved in Supabase `public.profiles.avatar_url`), and visible to organisers during application review with contact email & phone blurred until selected and explicitly consented.

## What Changed
- Added additive migration `supabase/migrations/202612310004_worker_profile_cards.sql` adding `bio`, `languages`, and `avatar_public_id` to `public.profiles`, supporting indexes, and strict RLS policies for org staff viewing applicant cards (`profiles_select_org_applicants`) and private contacts strictly when `status = 'selected'` (`profile_contacts_select_selected`).
- Added `src/lib/cloudinary/server.ts` (signed server-only upload/delete using built-in Node `crypto` + magic-byte image validation + forced `.webp` face-cropped transformation) and `src/app/api/profile/photo/route.ts` (`POST` & `DELETE`).
- Added `src/lib/profile/contact-reveal.ts` enforcing a single rule with no toggles: phone & email are strictly `null` (blurred placeholder) before selection and revealed only after the application is `selected`/`accepted`/`confirmed`. Flagged for DPDP/legal review in `docs/SECURITY.md`.
- Updated `next.config.ts` (`images.remotePatterns` for `res.cloudinary.com`) and `.env.example` (Cloudinary placeholders).
- Updated `src/app/api/profile/route.ts` to validate and save worker `bio` and `languages` (with Aadhaar check).
- Updated `src/app/api/agency/applications/[id]/route.ts` to return freshly verified server-gated `contact` reveal payload on status change.
- Built reusable `src/components/profile/worker-profile-card.tsx` (Option A: Aurora Light).
- Wired live editable card preview + photo upload/remove + bio + languages editor into `src/app/profile/page.tsx` and `src/components/profile/profile-client.tsx`.
- Fixed existing column bug in `src/app/agency/events/[id]/page.tsx` (`full_name` -> `display_name`, removed non-existent `profiles.phone_share_consent`), fetched real attendance counts & server-gated contact details, and upgraded `src/components/agency/event-operations-client.tsx` swipe card view to render `WorkerProfileCard` and persist real status changes via API.
- Added unit tests `tests/unit/cloudinary-server.test.ts` and `tests/unit/contact-reveal.test.ts`.

## Files
- `supabase/migrations/202612310004_worker_profile_cards.sql`
- `next.config.ts`
- `.env.example`
- `src/lib/cloudinary/server.ts`
- `tests/unit/cloudinary-server.test.ts`
- `src/lib/profile/contact-reveal.ts`
- `tests/unit/contact-reveal.test.ts`
- `src/app/api/profile/photo/route.ts`
- `src/app/api/profile/route.ts`
- `src/app/api/agency/applications/[id]/route.ts`
- `src/components/profile/worker-profile-card.tsx`
- `src/app/profile/page.tsx`
- `src/components/profile/profile-client.tsx`
- `src/app/agency/events/[id]/page.tsx`
- `src/components/agency/event-operations-client.tsx`

## Tests & Verification
- `npm run typecheck` — passed (0 errors)
- `npm run lint` — passed (0 errors, 1 pre-existing warning in `src/components/ui/city-select.tsx`)
- `npm test` — passed (9 test files, 50/50 tests including Cloudinary and contact-reveal tests)
- `npm run build` — passed (62/62 routes compiled cleanly)

## What Is Left / Next Step
- Run `supabase/migrations/202612310004_worker_profile_cards.sql` in the Supabase SQL Editor.
- Rotate `CLOUDINARY_API_SECRET` in Cloudinary before production deployment (shared earlier in chat).
- Optionally test photo upload live on `/profile` and organiser swipe card on `/agency/events/[id]`.
