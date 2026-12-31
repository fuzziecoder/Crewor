-- Fix missing write RLS policies on venues, positions, shifts, and benefits,
-- allow 'organiser' role in events_write_org_staff, and default venues.address.

alter table public.venues
  alter column address set default '';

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

drop policy if exists "venues_write_org_staff" on public.venues;
create policy "venues_write_org_staff"
  on public.venues for all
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

drop policy if exists "positions_write_org_staff" on public.positions;
create policy "positions_write_org_staff"
  on public.positions for all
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

drop policy if exists "shifts_write_org_staff" on public.shifts;
create policy "shifts_write_org_staff"
  on public.shifts for all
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

drop policy if exists "benefits_write_org_staff" on public.benefits;
create policy "benefits_write_org_staff"
  on public.benefits for all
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
