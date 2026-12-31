-- Crewor Worker Profile Cards (Additive Migration)
-- Adds card bio, languages, and Cloudinary avatar_public_id to public.profiles.
-- Enforces strict RLS:
--   1. Organisers can read non-contact profile cards ONLY for workers who applied to their events.
--   2. Organisers can read private phone contacts ONLY after the worker's application status is 'selected'.

-- 1. Additive profile card fields on public.profiles
alter table if exists public.profiles
  add column if not exists bio text,
  add column if not exists languages text[] not null default '{}'::text[],
  add column if not exists avatar_public_id text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_bio_max_len'
  ) then
    alter table public.profiles
      add constraint profiles_bio_max_len
      check (bio is null or char_length(trim(bio)) <= 160);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_languages_max_count'
  ) then
    alter table public.profiles
      add constraint profiles_languages_max_count
      check (coalesce(array_length(languages, 1), 0) <= 10);
  end if;
end
$$;

-- 2. Helpful indexes for org-scoped RLS policy checks (idempotent)
create index if not exists idx_applications_worker_event
  on public.applications (worker_id, event_id);

create index if not exists idx_applications_event_status
  on public.applications (event_id, status);

create index if not exists idx_memberships_user_org
  on public.memberships (user_id, org_id);

-- 3. Strict RLS: allow org staff to SELECT non-contact profile cards of applicants
--    who applied to events belonging to their organisation.
drop policy if exists "profiles_select_org_applicants" on public.profiles;
create policy "profiles_select_org_applicants"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1
      from public.applications a
      join public.events e on e.id = a.event_id
      join public.memberships m on m.org_id = e.org_id
      where a.worker_id = public.profiles.id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'recruiter', 'event_manager', 'organiser', 'team_leader')
    )
  );

-- 4. Strict RLS: allow org staff to SELECT private phone contact ONLY after
--    the worker is marked 'selected' for one of their organisation's events.
drop policy if exists "profile_contacts_select_consented_selected" on public.profile_contacts;
drop policy if exists "profile_contacts_select_selected" on public.profile_contacts;
create policy "profile_contacts_select_selected"
  on public.profile_contacts for select
  to authenticated
  using (
    exists (
      select 1
      from public.applications a
      join public.events e on e.id = a.event_id
      join public.memberships m on m.org_id = e.org_id
      where a.worker_id = public.profile_contacts.user_id
        and a.status = 'selected'
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'recruiter', 'event_manager', 'organiser', 'team_leader')
    )
  );

-- 5. Least-privilege explicit table grants (idempotent)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.profile_contacts to authenticated;
