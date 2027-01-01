-- Crewor Safe Account Deletion (Additive Migration)
-- Allows service_role (strictly server-only API routes) to set profiles.is_active = false
-- during self-service account deletion/anonymization without weakening runtime RLS or
-- letting normal users escalate is_admin or toggle is_active themselves.

create or replace function public.prevent_admin_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow trusted server-only service_role operations (e.g. self-service account deletion).
  if coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' then
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin and not public.is_platform_admin(auth.uid()) then
    raise exception 'Only platform admins can modify is_admin';
  end if;

  if new.is_active is distinct from old.is_active and not public.is_platform_admin(auth.uid()) then
    raise exception 'Only platform admins can modify is_active';
  end if;

  return new;
end;
$$;
