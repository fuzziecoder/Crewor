-- Crewor Phase 0 Foundation Migration
-- Tables: profiles, profile_contacts, organisations, memberships, audit_log
-- Security: RLS enabled on every table; 18+ age gate; no Aadhaar fields; server-enforced admin/verified transitions.

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Enums
create type public.org_status as enum ('pending', 'verified', 'suspended');
create type public.org_role as enum ('owner', 'recruiter', 'event_manager', 'team_leader', 'organiser');

-- 1. profiles (no Aadhaar columns ever)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) >= 2),
  dob date not null check (dob <= (current_date - interval '18 years')::date),
  city text not null check (char_length(trim(city)) >= 2),
  skills text[] not null default '{}',
  avatar_path text,
  is_admin boolean not null default false,
  age_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. profile_contacts (separated so phone numbers never leak in list/public queries)
create table public.profile_contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone text check (phone is null or char_length(phone) between 8 and 20),
  phone_share_consent boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger profile_contacts_updated_at
  before update on public.profile_contacts
  for each row execute function public.set_updated_at();

-- 3. organisations (agencies)
create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  city text not null check (char_length(trim(city)) >= 2),
  status public.org_status not null default 'pending',
  verification_notes text,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organisations_updated_at
  before update on public.organisations
  for each row execute function public.set_updated_at();

-- 4. memberships
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

-- 5. audit_log (immutable append-only)
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  org_id uuid references public.organisations(id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Security helper functions (SECURITY DEFINER to avoid recursive RLS lookups)
create or replace function public.is_platform_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_admin from public.profiles where id = check_user_id), false);
$$;

create or replace function public.is_org_member(target_org_id uuid, check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where org_id = target_org_id and user_id = check_user_id
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles public.org_role[], check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where org_id = target_org_id
      and user_id = check_user_id
      and role = any(allowed_roles)
  );
$$;

-- Guard: prevent non-admins from escalating profiles.is_admin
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
  return new;
end;
$$;

create trigger profiles_prevent_admin_escalation
  before update on public.profiles
  for each row execute function public.prevent_admin_escalation();

-- Guard: automatically assign creator as initial org owner
create or replace function public.handle_new_organisation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.memberships (org_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (org_id, user_id) do nothing;

  insert into public.audit_log (actor_id, org_id, entity_type, entity_id, action, metadata)
  values (new.created_by, new.id, 'organisation', new.id, 'org_created', jsonb_build_object('status', new.status));

  return new;
end;
$$;

create trigger organisations_after_insert
  after insert on public.organisations
  for each row execute function public.handle_new_organisation();

-- Guard: only platform admin can change organisation status / verification metadata
create or replace function public.guard_organisation_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.status is distinct from old.status
      or new.verified_at is distinct from old.verified_at
      or new.verified_by is distinct from old.verified_by)
     and not public.is_platform_admin(auth.uid()) then
    raise exception 'Only platform admins can change organisation verification status';
  end if;

  if new.status is distinct from old.status then
    insert into public.audit_log (actor_id, org_id, entity_type, entity_id, action, metadata)
    values (
      auth.uid(),
      new.id,
      'organisation',
      new.id,
      'org_status_changed',
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;

  return new;
end;
$$;

create trigger organisations_guard_verification
  before update on public.organisations
  for each row execute function public.guard_organisation_verification();

-- Enable RLS on ALL tables
alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.organisations enable row level security;
alter table public.memberships enable row level security;
alter table public.audit_log enable row level security;

-- RLS: profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_platform_admin());

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and is_admin = false);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id or public.is_platform_admin())
  with check (auth.uid() = id or public.is_platform_admin());

-- RLS: profile_contacts (owner only in Phase 0; Phase 1 extends to consented selected org staff)
create policy "profile_contacts_select_own"
  on public.profile_contacts for select
  using (auth.uid() = user_id or public.is_platform_admin());

create policy "profile_contacts_insert_own"
  on public.profile_contacts for insert
  with check (auth.uid() = user_id);

create policy "profile_contacts_update_own"
  on public.profile_contacts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS: organisations
create policy "organisations_select_member_or_admin"
  on public.organisations for select
  using (public.is_org_member(id) or public.is_platform_admin());

create policy "organisations_insert_pending"
  on public.organisations for insert
  with check (auth.uid() = created_by and status = 'pending');

create policy "organisations_update_owner_or_admin"
  on public.organisations for update
  using (public.has_org_role(id, array['owner'::public.org_role]) or public.is_platform_admin())
  with check (public.has_org_role(id, array['owner'::public.org_role]) or public.is_platform_admin());

-- RLS: memberships
create policy "memberships_select_org_or_admin"
  on public.memberships for select
  using (public.is_org_member(org_id) or public.is_platform_admin());

create policy "memberships_insert_owner_or_admin"
  on public.memberships for insert
  with check (
    (public.has_org_role(org_id, array['owner'::public.org_role]) and role <> 'owner')
    or public.is_platform_admin()
  );

create policy "memberships_update_owner_or_admin"
  on public.memberships for update
  using (public.has_org_role(org_id, array['owner'::public.org_role]) or public.is_platform_admin())
  with check (
    (public.has_org_role(org_id, array['owner'::public.org_role]) and role <> 'owner')
    or public.is_platform_admin()
  );

create policy "memberships_delete_owner_or_admin"
  on public.memberships for delete
  using (public.has_org_role(org_id, array['owner'::public.org_role]) or public.is_platform_admin());

-- RLS: audit_log (read-only for admin & org owner; no direct user writes)
create policy "audit_log_select_admin_or_org_owner"
  on public.audit_log for select
  using (
    public.is_platform_admin()
    or (org_id is not null and public.has_org_role(org_id, array['owner'::public.org_role]))
  );
