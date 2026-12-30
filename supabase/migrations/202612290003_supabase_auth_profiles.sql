-- Crewor Auth Migration (Supabase Auth + Additive Profile Hardening)
-- Safe to run in Supabase SQL Editor after 202612290001_phase0_foundation.sql & 202612290002_phase1_mvp.sql.
-- Also idempotent if re-run. Never modifies or recreates auth.users.

-- 1. Ensure updated_at helper exists
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Additively ensure public.profiles supports Supabase Auth signup before onboarding completes
alter table if exists public.profiles
  add column if not exists avatar_url text,
  add column if not exists is_active boolean not null default true;

-- Relax dob/city/age_confirmed_at to nullable pre-onboarding so auth.users trigger succeeds
-- immediately for email & Google OAuth signups, while keeping the strict 18+ CHECK whenever dob is set.
alter table if exists public.profiles
  alter column dob drop not null,
  alter column city drop not null,
  alter column age_confirmed_at drop not null;

-- Replace strict NOT NULL checks cleanly with nullable-safe checks (preserving 18+ gate)
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%dob%' or pg_get_constraintdef(oid) ilike '%city%')
  loop
    execute format('alter table public.profiles drop constraint if exists %I', c.conname);
  end loop;
end
$$;

alter table public.profiles
  add constraint profiles_dob_18_plus check (dob is null or dob <= (current_date - interval '18 years')::date),
  add constraint profiles_city_min_len check (city is null or char_length(trim(city)) >= 2);

-- Ensure updated_at trigger exists
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Block non-admins from escalating is_admin OR tampering with is_active
create or replace function public.prevent_admin_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_platform_admin(auth.uid()) then
    raise exception 'Only platform admins can modify is_admin';
  end if;

  if new.is_active is distinct from old.is_active and not public.is_platform_admin(auth.uid()) then
    raise exception 'Only platform admins can modify is_active';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_prevent_admin_escalation on public.profiles;
create trigger profiles_prevent_admin_escalation
  before update on public.profiles
  for each row execute function public.prevent_admin_escalation();

-- 4. Automatic profile creation when a user registers via Supabase Auth (Email or Google OAuth)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
  safe_display_name text;
  raw_avatar text;
  raw_phone text;
  raw_dob_text text;
  safe_dob date;
  raw_city text;
  safe_city text;
  safe_age_confirmed timestamptz;
  raw_role text;
  raw_org_name text;
  raw_org_city text;
begin
  raw_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'Crewor User'
  );

  if char_length(raw_name) < 2 then
    safe_display_name := 'Crewor User';
  else
    safe_display_name := left(raw_name, 80);
  end if;

  raw_avatar := nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', '')), '');
  raw_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  -- Never allow invalid or Aadhaar-like strings in phone metadata
  if raw_phone is not null and (char_length(raw_phone) < 8 or char_length(raw_phone) > 20) then
    raw_phone := null;
  end if;

  -- Read requested account role (only 'worker' or 'agency'; never grants admin)
  raw_role := lower(trim(coalesce(new.raw_user_meta_data ->> 'role', 'worker')));
  if raw_role not in ('worker', 'agency') then
    raw_role := 'worker';
  end if;

  -- Safely parse optional DOB from signup metadata (only checked & stored for workers, 18+ rule)
  safe_dob := null;
  if raw_role = 'worker' then
    raw_dob_text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'dob', '')), '');
    if raw_dob_text ~ '^\d{4}-\d{2}-\d{2}$' then
      begin
        if raw_dob_text::date <= (current_date - interval '18 years')::date then
          safe_dob := raw_dob_text::date;
        end if;
      exception when others then
        safe_dob := null;
      end;
    end if;
  end if;

  raw_city := nullif(trim(coalesce(new.raw_user_meta_data ->> 'city', '')), '');
  if raw_city is not null and char_length(raw_city) >= 2 then
    safe_city := left(raw_city, 60);
  else
    safe_city := null;
  end if;

  if raw_role = 'worker' and safe_dob is not null and safe_city is not null then
    safe_age_confirmed := now();
  else
    safe_age_confirmed := null;
  end if;

  -- Never trust client metadata for admin privileges or account status
  insert into public.profiles (
    id,
    display_name,
    dob,
    city,
    avatar_url,
    is_admin,
    is_active,
    age_confirmed_at
  )
  values (
    new.id,
    safe_display_name,
    safe_dob,
    safe_city,
    raw_avatar,
    false,
    true,
    safe_age_confirmed
  )
  on conflict (id) do nothing;

  -- Separate private contact record (phone stays hidden until selected + explicitly consented)
  insert into public.profile_contacts (
    user_id,
    phone,
    phone_share_consent
  )
  values (
    new.id,
    raw_phone,
    false
  )
  on conflict (user_id) do nothing;

  -- If user signed up as an agency ("Hire a crew") with valid org details, create a pending organisation.
  -- Existing handle_new_organisation trigger automatically grants 'owner' membership.
  raw_org_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'org_name', '')), '');
  raw_org_city := nullif(trim(coalesce(new.raw_user_meta_data ->> 'org_city', '')), '');

  if raw_role = 'agency'
     and safe_city is not null
     and raw_org_name is not null and char_length(raw_org_name) >= 2
     and raw_org_city is not null and char_length(raw_org_city) >= 2 then
    insert into public.organisations (name, city, status, created_by)
    values (left(raw_org_name, 120), left(raw_org_city, 60), 'pending', new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 5. Backfill any existing auth.users rows that do not yet have a public.profiles row
insert into public.profiles (id, display_name, avatar_url, is_admin, is_active)
select
  u.id,
  case
    when char_length(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(coalesce(u.email, ''), '@', 1), 'Crewor User'))) >= 2
      then left(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(coalesce(u.email, ''), '@', 1), 'Crewor User')), 80)
    else 'Crewor User'
  end,
  nullif(trim(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '')), ''),
  false,
  true
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- 6. Ensure strict RLS policies on public.profiles
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_platform_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and is_admin = false and is_active = true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id or public.is_platform_admin())
  with check (auth.uid() = id or public.is_platform_admin());

-- 7. Lightweight Postgres rate-limit table for serverless auth endpoints (no Redis needed)
create table if not exists public.auth_rate_limits (
  key text not null,
  window_start timestamptz not null,
  attempt_count integer not null default 1,
  primary key (key, window_start)
);

alter table public.auth_rate_limits enable row level security;
-- No direct client policies: accessible only via service_role / server-side RPC.

create or replace function public.check_auth_rate_limit(
  p_key text,
  p_window_seconds integer default 60,
  p_max_attempts integer default 10
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket timestamptz;
  v_count integer;
begin
  v_bucket := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.auth_rate_limits (key, window_start, attempt_count)
  values (left(p_key, 128), v_bucket, 1)
  on conflict (key, window_start)
  do update set attempt_count = public.auth_rate_limits.attempt_count + 1
  returning attempt_count into v_count;

  -- Opportunistic cleanup of old buckets (> 1 day)
  delete from public.auth_rate_limits where window_start < now() - interval '1 day';

  return v_count <= p_max_attempts;
end;
$$;

revoke all on function public.check_auth_rate_limit(text, integer, integer) from public;
grant execute on function public.check_auth_rate_limit(text, integer, integer) to service_role;
