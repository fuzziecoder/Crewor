-- CREWW Extensions Migration (Steps 2-14)
-- Strictly additive: reuses existing profiles, organisations, memberships, venues, events,
-- positions, shifts, benefits, teams, applications, offers, assignments, notifications,
-- attendance, incidents, payments, certificates, and audit_log.

-- 1. Extend existing enums safely
do $$ begin
  alter type public.payment_status add value if not exists 'processing';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.payment_status add value if not exists 'failed';
exception when duplicate_object then null; end $$;

-- 2. Extend existing tables with non-breaking nullable/defaulted columns
alter table public.venues
  add column if not exists is_tba boolean not null default false,
  add column if not exists pin_confirmed boolean not null default false;

alter table public.events
  add column if not exists location_tba boolean not null default false,
  add column if not exists travel_allowance_inr integer check (travel_allowance_inr is null or travel_allowance_inr >= 0),
  add column if not exists food_provided boolean not null default false,
  add column if not exists spot_payment boolean not null default false,
  add column if not exists pay_date date,
  add column if not exists languages text[] not null default '{}',
  add column if not exists is_urgent boolean not null default false,
  add column if not exists urgent_expires_at timestamptz,
  add column if not exists is_paused boolean not null default false,
  add column if not exists photo_id_note text,
  add column if not exists moderated_hidden boolean not null default false;

alter table public.benefits
  add column if not exists available_qty integer not null default 0 check (available_qty >= 0),
  add column if not exists assigned_qty integer not null default 0 check (assigned_qty >= 0),
  add column if not exists eligibility_note text,
  add column if not exists distribution_status text not null default 'pending' check (distribution_status in ('pending', 'in_progress', 'completed'));

alter table public.payments
  add column if not exists due_date date,
  add column if not exists payment_ref text,
  add column if not exists proof_storage_path text;

alter table public.certificates
  add column if not exists certificate_code text unique,
  add column if not exists is_published boolean not null default false,
  add column if not exists verified_hours numeric(6,2) not null default 0;

alter table public.incidents
  add column if not exists severity text not null default 'normal' check (severity in ('normal', 'high', 'safety')),
  add column if not exists is_safety_escalation boolean not null default false;

alter table public.profiles
  add column if not exists preferred_language text not null default 'en' check (preferred_language in ('en', 'ta', 'hi')),
  add column if not exists urgent_alerts_enabled boolean not null default true,
  add column if not exists passport_public_fields jsonb not null default '{"skills":true,"events":true,"hours":true,"certificates":true}'::jsonb;

-- 3. New tables (no duplicates)

-- 3a. Feature flags (Community NGO & For Cause disabled by default)
create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text not null default '',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

insert into public.feature_flags (key, enabled, description) values
  ('community_ngo', false, 'Separate NGO volunteering tab and routes'),
  ('community_for_cause', false, 'Separate For Cause volunteering tab and routes'),
  ('licensed_payments', false, 'Licensed payment gateway (disabled pending legal/regulatory review)')
on conflict (key) do nothing;

-- 3b. Event application form builder fields (blocks Aadhaar/PAN in label/key via check)
create table if not exists public.event_form_fields (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  field_key text not null,
  label text not null,
  field_type text not null check (field_type in ('text', 'select', 'multiselect', 'boolean', 'photo', 'phone', 'date')),
  required boolean not null default false,
  reason text,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  check (lower(field_key) !~ '(aadhaar|aadhar|pan_card|pan_number)'),
  check (lower(label) !~ '(aadhaar|aadhar|\bpan\b)'),
  check (lower(field_key) not in ('gender', 'height', 'photo') or char_length(trim(coalesce(reason, ''))) >= 5)
);

-- 3c. Event tasks
create table if not exists public.event_tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  description text,
  assigned_worker_id uuid references public.profiles(id) on delete set null,
  assigned_team_id uuid references public.teams(id) on delete set null,
  due_at timestamptz,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3d. Backup crew
create table if not exists public.backup_crew (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  position_id uuid references public.positions(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  priority integer not null default 1 check (priority >= 1),
  status text not null default 'standby' check (status in ('standby', 'notified', 'activated', 'declined')),
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, worker_id)
);

-- 3e. Bulk email templates & delivery logs (never expose recipients to each other)
create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organisations(id) on delete cascade,
  slug text not null,
  name text not null,
  subject text not null,
  body_html text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  recipient_user_id uuid references public.profiles(id) on delete set null,
  recipient_email text not null,
  template_slug text,
  subject text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'retrying')),
  scheduled_for timestamptz,
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3f. Web Push subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  created_at timestamptz not null default now()
);

-- 3g. Benefit distributions
create table if not exists public.benefit_distributions (
  id uuid primary key default gen_random_uuid(),
  benefit_id uuid not null references public.benefits(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  status text not null default 'distributed' check (status in ('pending', 'distributed', 'returned')),
  distributed_by uuid references public.profiles(id),
  distributed_at timestamptz not null default now(),
  remarks text,
  unique (benefit_id, worker_id)
);

-- 3h. Organiser checklists
create table if not exists public.organiser_checklists (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  item_key text not null,
  label text not null,
  completed boolean not null default false,
  completed_by uuid references public.profiles(id),
  completed_at timestamptz,
  unique (event_id, item_key)
);

-- 3i. Squad applications (individual member consent required)
create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  leader_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.squad_members (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  consented boolean not null default false,
  consented_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  unique (squad_id, user_id)
);

-- 3j. Separate Community partners & aggregate impact reports (never mixed with commercial gig pay)
create table if not exists public.community_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('ride_for_cause', 'food_drive', 'cleanup', 'education', 'disaster_relief', 'community_support')),
  city text not null,
  verified boolean not null default false,
  safeguarding_contact text,
  doc_storage_path text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.community_impact_reports (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.community_partners(id) on delete cascade,
  title text not null,
  total_volunteers integer not null default 0 check (total_volunteers >= 0),
  volunteer_hours numeric(8,2) not null default 0 check (volunteer_hours >= 0),
  food_distributed integer not null default 0 check (food_distributed >= 0),
  locations_covered integer not null default 0 check (locations_covered >= 0),
  beneficiaries_aggregate integer not null default 0 check (beneficiaries_aggregate >= 0),
  reported_at timestamptz not null default now()
);

-- 3k. User reports & moderation
create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reported_event_id uuid references public.events(id) on delete set null,
  reason text not null check (char_length(trim(reason)) >= 5),
  status text not null default 'open' check (status in ('open', 'reviewing', 'actioned', 'dismissed')),
  resolution_note text,
  created_at timestamptz not null default now()
);

-- 4. Atomic RPC: distribute benefit safely within available quantity
create or replace function public.distribute_benefit_atomic(
  p_benefit_id uuid,
  p_worker_id uuid,
  p_quantity integer default 1,
  p_remarks text default null
)
returns public.benefit_distributions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_benefit public.benefits;
  v_row public.benefit_distributions;
begin
  select * into v_benefit from public.benefits where id = p_benefit_id for update;
  if not found then raise exception 'Benefit not found'; end if;
  if v_benefit.assigned_qty + p_quantity > v_benefit.available_qty then
    raise exception 'Insufficient benefit quantity available';
  end if;

  update public.benefits
    set assigned_qty = assigned_qty + p_quantity,
        distribution_status = case
          when assigned_qty + p_quantity >= available_qty then 'completed'
          else 'in_progress'
        end
    where id = p_benefit_id;

  insert into public.benefit_distributions (benefit_id, worker_id, quantity, distributed_by, remarks)
    values (p_benefit_id, p_worker_id, p_quantity, auth.uid(), p_remarks)
    returning * into v_row;

  return v_row;
end;
$$;

-- 5. Enable RLS on ALL new tables
alter table public.feature_flags enable row level security;
alter table public.event_form_fields enable row level security;
alter table public.event_tasks enable row level security;
alter table public.backup_crew enable row level security;
alter table public.email_templates enable row level security;
alter table public.email_logs enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.benefit_distributions enable row level security;
alter table public.organiser_checklists enable row level security;
alter table public.squads enable row level security;
alter table public.squad_members enable row level security;
alter table public.community_partners enable row level security;
alter table public.community_impact_reports enable row level security;
alter table public.user_reports enable row level security;

-- RLS Policies
create policy "feature_flags_select_public" on public.feature_flags for select using (true);
create policy "feature_flags_admin_write" on public.feature_flags for all using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "event_form_fields_select_scoped" on public.event_form_fields for select
  using (exists (select 1 from public.events e where e.id = event_id and (e.status = 'published' or public.is_org_member(e.org_id) or public.is_platform_admin())));

create policy "event_tasks_select_scoped" on public.event_tasks for select
  using (assigned_worker_id = auth.uid() or public.can_access_event_group(event_id));

create policy "backup_crew_select_scoped" on public.backup_crew for select
  using (worker_id = auth.uid() or public.can_access_event_group(event_id));

create policy "email_templates_select_org" on public.email_templates for select
  using (org_id is null or public.is_org_member(org_id) or public.is_platform_admin());

create policy "email_logs_select_admin_or_recipient" on public.email_logs for select
  using (recipient_user_id = auth.uid() or public.is_platform_admin());

create policy "push_subscriptions_own" on public.push_subscriptions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "benefit_distributions_select_scoped" on public.benefit_distributions for select
  using (worker_id = auth.uid() or public.is_platform_admin() or exists (
    select 1 from public.benefits b join public.events e on e.id = b.event_id
    where b.id = benefit_id and public.is_org_member(e.org_id)
  ));

create policy "organiser_checklists_select_org" on public.organiser_checklists for select
  using (public.is_platform_admin() or exists (
    select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id)
  ));

create policy "squads_select_member_or_admin" on public.squads for select
  using (leader_id = auth.uid() or public.is_platform_admin() or exists (
    select 1 from public.squad_members sm where sm.squad_id = id and sm.user_id = auth.uid()
  ));

create policy "squad_members_select_own_or_leader" on public.squad_members for select
  using (user_id = auth.uid() or public.is_platform_admin() or exists (
    select 1 from public.squads s where s.id = squad_id and s.leader_id = auth.uid()
  ));

create policy "community_partners_select_verified_or_admin" on public.community_partners for select
  using (verified = true or created_by = auth.uid() or public.is_platform_admin());

create policy "community_impact_reports_select_public_verified" on public.community_impact_reports for select
  using (public.is_platform_admin() or exists (
    select 1 from public.community_partners cp where cp.id = partner_id and cp.verified = true
  ));

create policy "user_reports_select_own_or_admin" on public.user_reports for select
  using (reporter_id = auth.uid() or public.is_platform_admin());

create policy "user_reports_insert_authenticated" on public.user_reports for insert
  with check (reporter_id = auth.uid());
