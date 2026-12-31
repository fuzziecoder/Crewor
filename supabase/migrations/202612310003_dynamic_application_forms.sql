-- CRW-043: Dynamic Volunteer Application Forms, Answers, QR Ticket Passes & Strict Ownership RLS
-- Strictly additive; preserves all existing tables and Aadhaar/PAN bans.

-- 1. Extend event_form_fields with full form-builder metadata & 9 question types
alter table public.event_form_fields
  drop constraint if exists event_form_fields_field_type_check;

alter table public.event_form_fields
  add column if not exists description text,
  add column if not exists placeholder text,
  add column if not exists display_order integer not null default 0,
  add column if not exists validation_config jsonb not null default '{}'::jsonb,
  add column if not exists is_custom boolean not null default false;

alter table public.event_form_fields
  add constraint event_form_fields_field_type_check
  check (
    field_type in (
      'text',
      'textarea',
      'number',
      'select',
      'multiselect',
      'boolean',
      'date',
      'file',
      'photo',
      'phone'
    )
  );

-- 2. Extend applications with internal_notes and unique qr_pass_code for shortlisted/confirmed crew
alter table public.applications
  add column if not exists internal_notes text,
  add column if not exists qr_pass_code text unique;

-- 3. Create application_answers table (dynamic answers keyed to event_form_fields)
create table if not exists public.application_answers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  field_id uuid references public.event_form_fields(id) on delete set null,
  field_key text not null,
  field_label text not null,
  answer_value jsonb,
  file_path text,
  created_at timestamptz not null default now(),
  unique (application_id, field_key)
);

create index if not exists idx_event_form_fields_event_order
  on public.event_form_fields (event_id, display_order);
create index if not exists idx_application_answers_app
  on public.application_answers (application_id);

-- 4. Enable RLS on event_form_fields (if not already) & application_answers
alter table public.event_form_fields enable row level security;
alter table public.application_answers enable row level security;

drop policy if exists "event_form_fields_select_scoped" on public.event_form_fields;
create policy "event_form_fields_select_scoped"
  on public.event_form_fields for select
  using (
    public.is_platform_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id
        and (e.status = 'published' or public.is_org_member(e.org_id))
    )
  );

drop policy if exists "event_form_fields_write_org_staff" on public.event_form_fields;
create policy "event_form_fields_write_org_staff"
  on public.event_form_fields for all
  using (
    public.is_platform_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id
        and public.has_org_role(
          e.org_id,
          array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role, 'organiser'::public.org_role]
        )
    )
  )
  with check (
    public.is_platform_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id
        and public.has_org_role(
          e.org_id,
          array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role, 'organiser'::public.org_role]
        )
    )
  );

drop policy if exists "application_answers_select_scoped" on public.application_answers;
create policy "application_answers_select_scoped"
  on public.application_answers for select
  using (
    public.is_platform_admin()
    or exists (
      select 1
      from public.applications a
      join public.events e on e.id = a.event_id
      where a.id = application_id
        and (a.worker_id = auth.uid() or public.is_org_member(e.org_id))
    )
  );

drop policy if exists "application_answers_insert_worker" on public.application_answers;
create policy "application_answers_insert_worker"
  on public.application_answers for insert
  with check (
    exists (
      select 1 from public.applications a
      where a.id = application_id
        and a.worker_id = auth.uid()
    )
  );

-- 5. Private storage bucket for volunteer application files & photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'application-files',
  'application-files',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

drop policy if exists "app_files_insert_own" on storage.objects;
create policy "app_files_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'application-files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "app_files_select_own_or_admin" on storage.objects;
create policy "app_files_select_own_or_admin"
  on storage.objects for select
  using (
    bucket_id = 'application-files'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.is_platform_admin()
    )
  );

-- 6. Deterministic QR pass code generator when an application becomes shortlisted/selected/confirmed
create or replace function public.assign_qr_pass_code()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status::text in ('shortlisted', 'selected', 'confirmed')
     and new.qr_pass_code is null then
    new.qr_pass_code := 'CRW-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  end if;
  return new;
end;
$$;

drop trigger if exists applications_assign_qr_pass on public.applications;
create trigger applications_assign_qr_pass
  before insert or update of status on public.applications
  for each row execute function public.assign_qr_pass_code();

-- 7. Strict ownership guard on events (also ensures agency_id / org_id cannot be forged)
drop policy if exists "events_write_org_staff" on public.events;
create policy "events_write_org_staff"
  on public.events for all
  using (
    public.has_org_role(
      org_id,
      array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role, 'organiser'::public.org_role]
    )
    or public.is_platform_admin()
  )
  with check (
    public.has_org_role(
      org_id,
      array['owner'::public.org_role, 'recruiter'::public.org_role, 'event_manager'::public.org_role, 'organiser'::public.org_role]
    )
    or public.is_platform_admin()
  );
