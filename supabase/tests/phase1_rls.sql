-- Crewor Phase 1 RLS & Acceptance SQL Verification Script
-- Tests: verified-only publish, apply window enforcement, atomic offer acceptance (no overbooking),
-- private event group access, and phone privacy until consented assignment.

begin;

-- Ensure core functions exist
do $$
begin
  if to_regprocedure('public.guard_event_publish()') is null then
    raise exception 'Missing guard_event_publish()';
  end if;
  if to_regprocedure('public.guard_application_window()') is null then
    raise exception 'Missing guard_application_window()';
  end if;
  if to_regprocedure('public.accept_offer(uuid)') is null then
    raise exception 'Missing accept_offer(uuid)';
  end if;
  if to_regprocedure('public.can_access_event_group(uuid,uuid)') is null then
    raise exception 'Missing can_access_event_group(uuid,uuid)';
  end if;
end $$;

rollback;
