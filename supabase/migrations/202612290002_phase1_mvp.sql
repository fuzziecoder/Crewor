-- Crewor Phase 1 Events, Shifts, Pipeline, Groups, Attendance, Issues & Payments Migration
-- Covers: CRW-008, CRW-014, CRW-018, CRW-020

-- Enums
create type public.event_category as enum (
  'tech', 'weddings', 'catering', 'corporate', 'promotions', 'concerts', 'sports', 'community'
);
create type public.pay_type as enum ('paid', 'stipend', 'unpaid', 'benefit_only');
create type public.event_status as enum ('draft', 'published', 'closed');
create type public.application_status as enum (
  'applied', 'shortlisted', 'waitlisted', 'selected', 'rejected', 'withdrawn'
);
create type public.offer_status as enum ('pending', 'accepted', 'declined', 'expired');
create type public.incident_status as enum ('open', 'in_progress', 'resolved', 'dismissed');
create type public.payment_status as enum ('pending', 'approved', 'paid', 'disputed');

-- 1. venues
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations(id) on delete cascade,
  name text not null,
  city text not null,
  address text not null,
  map_url text not null,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger venues_updated_at before update on public.venues for each row execute function public.set_updated_at();

-- 2. events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations(id) on delete cascade,
  venue_id uuid references public.venues(id) on delete set null,
  title text not null check (char_length(trim(title)) >= 3),
  category public.event_category not null,
  description text not null default '',
  city text not null,
  pay_type public.pay_type not null default 'paid',
  status public.event_status not null default 'draft',
  is_volunteer boolean not null default false,
  apply_open_at timestamptz,
  apply_close_at timestamptz,
  dress_code text,
  source_whatsapp_text text,
  published_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (apply_open_at is null or apply_close_at is null or apply_close_at > apply_open_at)
);
create trigger events_updated_at before update on public.events for each row execute function public.set_updated_at();

-- Guard: ONLY verified organisations can publish events (Acceptance test #2)
create or replace function public.guard_event_publish()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_status public.org_status;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    select status into v_org_status from public.organisations where id = new.org_id;
    if v_org_status is distinct from 'verified' then
      raise exception 'Only verified agencies can publish events';
    end if;
    new.published_at = coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create trigger events_guard_publish
  before insert or update on public.events
  for each row execute function public.guard_event_publish();

-- 3. positions
create table public.positions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null,
  headcount integer not null check (headcount > 0),
  confirmed_count integer not null default 0 check (confirmed_count >= 0 and confirmed_count <= headcount),
  pay_amount_inr integer check (pay_amount_inr is null or pay_amount_inr >= 0),
  pay_note text,
  gender_requirement text,
  gender_requirement_reason text,
  photo_requirement_reason text,
  created_at timestamptz not null default now(),
  check (gender_requirement is null or char_length(trim(coalesce(gender_requirement_reason, ''))) >= 5)
);

-- 4. shifts
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  label text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reporting_note text,
  check (end_at > start_at)
);

-- 5. benefits
create table public.benefits (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null,
  detail text
);

-- 6. teams
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  team_leader_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 7. applications (Server-enforced apply window - Acceptance test #4)
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  status public.application_status not null default 'applied',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (position_id, worker_id)
);
create trigger applications_updated_at before update on public.applications for each row execute function public.set_updated_at();

create or replace function public.guard_application_window()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
begin
  select * into v_event from public.events where id = new.event_id;
  if v_event.status is distinct from 'published' then
    raise exception 'Applications are only open for published events';
  end if;
  if v_event.apply_open_at is not null and now() < v_event.apply_open_at then
    raise exception 'Application window has not opened yet';
  end if;
  if v_event.apply_close_at is not null and now() > v_event.apply_close_at then
    raise exception 'Application window has closed';
  end if;
  return new;
end;
$$;

create trigger applications_guard_window
  before insert on public.applications
  for each row execute function public.guard_application_window();

-- 8. application_history (append-only)
create table public.application_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by uuid references public.profiles(id),
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.log_application_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    insert into public.application_history (application_id, from_status, to_status, changed_by)
    values (new.id, case when tg_op = 'INSERT' then null else old.status end, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger applications_log_history
  after insert or update on public.applications
  for each row execute function public.log_application_status();

-- 9. offers
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  agreed_pay_inr integer check (agreed_pay_inr is null or agreed_pay_inr >= 0),
  status public.offer_status not null default 'pending',
  expires_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

-- 10. assignments (confirmed crew only)
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  offer_id uuid unique references public.offers(id) on delete set null,
  qr_token_hash text not null default encode(gen_random_bytes(16), 'hex'),
  agreed_pay_inr integer check (agreed_pay_inr is null or agreed_pay_inr >= 0),
  created_at timestamptz not null default now(),
  unique (position_id, worker_id)
);

-- Atomic RPC: Worker accepts offer -> prevents overbooking & duplicate confirmation (Acceptance test #5)
create or replace function public.accept_offer(p_offer_id uuid)
returns public.assignments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offer public.offers;
  v_position public.positions;
  v_assignment public.assignments;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Offer not found';
  end if;
  if v_offer.worker_id <> auth.uid() then
    raise exception 'Only the offered worker can accept this offer';
  end if;
  if v_offer.status <> 'pending' then
    raise exception 'Offer is no longer pending';
  end if;
  if v_offer.expires_at is not null and now() > v_offer.expires_at then
    update public.offers set status = 'expired', responded_at = now() where id = p_offer_id;
    raise exception 'Offer has expired';
  end if;

  select * into v_position from public.positions where id = v_offer.position_id for update;
  if v_position.confirmed_count >= v_position.headcount then
    raise exception 'Position is already full';
  end if;

  update public.positions
    set confirmed_count = confirmed_count + 1
    where id = v_position.id;

  update public.offers
    set status = 'accepted', responded_at = now()
    where id = p_offer_id;

  insert into public.assignments (event_id, position_id, worker_id, offer_id, agreed_pay_inr)
    values (v_offer.event_id, v_offer.position_id, v_offer.worker_id, v_offer.id, v_offer.agreed_pay_inr)
    returning * into v_assignment;

  return v_assignment;
end;
$$;

-- Helper: Is user confirmed or authorised staff for an event? (Acceptance test #6)
create or replace function public.can_access_event_group(target_event_id uuid, check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_platform_admin(check_user_id)
    or exists (
      select 1 from public.assignments
      where event_id = target_event_id and worker_id = check_user_id
    )
    or exists (
      select 1 from public.teams
      where event_id = target_event_id and team_leader_id = check_user_id
    )
    or exists (
      select 1 from public.events e
      join public.memberships m on m.org_id = e.org_id
      where e.id = target_event_id and m.user_id = check_user_id
    );
$$;

-- 11. channels & messages (private event group)
create table public.channels (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1),
  is_announcement boolean not null default false,
  storage_path text, -- private bucket, served with signed expiring URLs only
  created_at timestamptz not null default now()
);

-- 12. notifications (in-app)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 13. attendance (unique check-in blocks duplicates; corrections audited - Acceptance test #8)
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.assignments(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  check_in_at timestamptz,
  check_out_at timestamptz,
  scanned_by uuid references public.profiles(id),
  correction_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out_at is null or check_in_at is null or check_out_at >= check_in_at)
);
create trigger attendance_updated_at before update on public.attendance for each row execute function public.set_updated_at();

create or replace function public.log_attendance_correction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.correction_note is not null and (tg_op = 'INSERT' or new.correction_note is distinct from old.correction_note) then
    insert into public.audit_log (actor_id, entity_type, entity_id, action, metadata)
    values (
      auth.uid(),
      'attendance',
      new.id,
      'attendance_corrected',
      jsonb_build_object(
        'check_in_at', new.check_in_at,
        'check_out_at', new.check_out_at,
        'note', new.correction_note
      )
    );
  end if;
  return new;
end;
$$;

create trigger attendance_log_correction
  after insert or update on public.attendance
  for each row execute function public.log_attendance_correction();

-- 14. incidents + incident_history (owner, status, history - Acceptance test #7)
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null,
  status public.incident_status not null default 'open',
  photo_storage_path text, -- private signed URL only
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger incidents_updated_at before update on public.incidents for each row execute function public.set_updated_at();

create table public.incident_history (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  from_status public.incident_status,
  to_status public.incident_status not null,
  changed_by uuid references public.profiles(id),
  note text,
  created_at timestamptz not null default now()
);

-- 15. payments (workers see agreed pay/status & can dispute - Acceptance test #10)
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.assignments(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  agreed_amount_inr integer not null check (agreed_amount_inr >= 0),
  status public.payment_status not null default 'pending',
  dispute_note text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payments_updated_at before update on public.payments for each row execute function public.set_updated_at();

-- 16. certificates (Phase 2 stub)
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.assignments(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  storage_path text,
  issued_at timestamptz
);

-- Enable RLS on ALL Phase 1 tables
alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.positions enable row level security;
alter table public.shifts enable row level security;
alter table public.benefits enable row level security;
alter table public.teams enable row level security;
alter table public.applications enable row level security;
alter table public.application_history enable row level security;
alter table public.offers enable row level security;
alter table public.assignments enable row level security;
alter table public.channels enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.attendance enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_history enable row level security;
alter table public.payments enable row level security;
alter table public.certificates enable row level security;

-- Public reads for published events
create policy "events_select_published_or_org"
  on public.events for select
  using (status = 'published' or public.is_org_member(org_id) or public.is_platform_admin());

create policy "events_write_org_staff"
  on public.events for all
  using (public.has_org_role(org_id, array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role]) or public.is_platform_admin())
  with check (public.has_org_role(org_id, array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role]) or public.is_platform_admin());

create policy "venues_select_public_or_org"
  on public.venues for select
  using (
    public.is_org_member(org_id)
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.venue_id = id and e.status = 'published')
  );

create policy "positions_select_published_or_org"
  on public.positions for select
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id and (e.status = 'published' or public.is_org_member(e.org_id) or public.is_platform_admin())
    )
  );

create policy "shifts_select_published_or_org"
  on public.shifts for select
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id and (e.status = 'published' or public.is_org_member(e.org_id) or public.is_platform_admin())
    )
  );

create policy "benefits_select_published_or_org"
  on public.benefits for select
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id and (e.status = 'published' or public.is_org_member(e.org_id) or public.is_platform_admin())
    )
  );

create policy "teams_select_event_access"
  on public.teams for select
  using (public.can_access_event_group(event_id));

create policy "applications_select_worker_or_org"
  on public.applications for select
  using (
    worker_id = auth.uid()
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

create policy "applications_insert_worker"
  on public.applications for insert
  with check (worker_id = auth.uid());

create policy "applications_update_worker_or_org"
  on public.applications for update
  using (
    worker_id = auth.uid()
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

create policy "application_history_select_scoped"
  on public.application_history for select
  using (
    exists (
      select 1 from public.applications a
      where a.id = application_id and (
        a.worker_id = auth.uid()
        or public.is_platform_admin()
        or exists (select 1 from public.events e where e.id = a.event_id and public.is_org_member(e.org_id))
      )
    )
  );

create policy "offers_select_worker_or_org"
  on public.offers for select
  using (
    worker_id = auth.uid()
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

create policy "assignments_select_worker_or_org"
  on public.assignments for select
  using (worker_id = auth.uid() or public.can_access_event_group(event_id));

create policy "channels_select_event_group"
  on public.channels for select
  using (public.can_access_event_group(event_id));

create policy "messages_select_event_group"
  on public.messages for select
  using (
    exists (select 1 from public.channels c where c.id = channel_id and public.can_access_event_group(c.event_id))
  );

create policy "messages_insert_event_group"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (select 1 from public.channels c where c.id = channel_id and public.can_access_event_group(c.event_id))
  );

create policy "notifications_select_own"
  on public.notifications for select
  using (user_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "attendance_select_worker_or_staff"
  on public.attendance for select
  using (worker_id = auth.uid() or public.can_access_event_group(event_id));

create policy "incidents_select_event_group"
  on public.incidents for select
  using (reporter_id = auth.uid() or owner_id = auth.uid() or public.can_access_event_group(event_id));

create policy "incidents_insert_event_group"
  on public.incidents for insert
  with check (reporter_id = auth.uid() and public.can_access_event_group(event_id));

create policy "incident_history_select_scoped"
  on public.incident_history for select
  using (
    exists (select 1 from public.incidents i where i.id = incident_id and (i.reporter_id = auth.uid() or i.owner_id = auth.uid() or public.can_access_event_group(i.event_id)))
  );

create policy "payments_select_worker_or_org"
  on public.payments for select
  using (
    worker_id = auth.uid()
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

create policy "payments_worker_dispute"
  on public.payments for update
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid() and status = 'disputed');

create policy "certificates_select_worker_or_org"
  on public.certificates for select
  using (
    worker_id = auth.uid()
    or public.is_platform_admin()
    or exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

-- Extend profile_contacts read policy: selected & consented workers only (Acceptance test #1)
create policy "profile_contacts_select_selected_consented_org"
  on public.profile_contacts for select
  using (
    phone_share_consent = true
    and exists (
      select 1 from public.assignments a
      join public.events e on e.id = a.event_id
      join public.memberships m on m.org_id = e.org_id
      where a.worker_id = profile_contacts.user_id
        and m.user_id = auth.uid()
    )
  );
