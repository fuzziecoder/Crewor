# Database & RLS (`docs/DATABASE.md`)

All schema changes go through versioned SQL files in `supabase/migrations/`. Every table has **Row Level Security (RLS)** enabled.

## Phase 0 Tables (`202612290001_phase0_foundation.sql`)
| Table | Columns (Key) | RLS Policy Summary |
|---|---|---|
| `profiles` | `id` (PK → `auth.users`), `display_name`, `dob` (`>= 18` check), `city`, `skills[]`, `is_admin`, `age_confirmed_at`, `created_at`, `updated_at` | Owner reads/updates own row (cannot self-promote `is_admin`); platform admin reads all. |
| `profile_contacts` | `user_id` (PK → `profiles`), `phone`, `phone_share_consent` | Owner reads/updates own row only. Phase 1 extends read access strictly to org staff when a worker has an accepted offer/assignment AND `phone_share_consent = true`. |
| `organisations` | `id`, `name`, `city`, `status` (`pending`/`verified`/`suspended`), `verified_at`, `verified_by`, `created_by` | Members read own org; authenticated users can insert a `pending` org; only platform admin updates `status` / `verified_*`. |
| `memberships` | `id`, `org_id`, `user_id`, `role` (`owner`/`recruiter`/`event_manager`/`team_leader`/`organiser`), `UNIQUE(org_id, user_id)` | Members read org members; org `owner` manages non-owner roles; creator becomes initial `owner` via trigger/policy. |
| `audit_log` | `id`, `actor_id`, `org_id`, `entity_type`, `entity_id`, `action`, `metadata` (jsonb), `created_at` | Read-only for platform admins and org owners (for their org). Inserts happen via `SECURITY DEFINER` triggers/RPCs only. |

## Planned Phase 1 Tables
`venues`, `events`, `positions`, `shifts`, `applications`, `application_history`, `offers`, `assignments`, `teams`, `channels`, `messages`, `notifications`, `attendance`, `incidents`, `payments`, `benefits`, `certificates` (stub).
