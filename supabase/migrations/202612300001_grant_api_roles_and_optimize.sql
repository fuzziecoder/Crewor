-- Crewor Data API Grants & Performance Optimization Migration
-- Fixes Postgres 42501 ("permission denied for table ...") errors seen in Supabase logs
-- when the project's default privileges do not auto-grant public tables to API roles.
-- Safe, idempotent, and least-privilege: RLS stays enabled on every table.

-- 1. Schema usage
grant usage on schema public to anon, authenticated, service_role;

-- 2. Service role (strictly server-only) gets full access to all existing public tables & sequences
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 3. Phase 0 / Auth core tables — authenticated users (RLS still enforces row-level ownership)
do $$
begin
  if to_regclass('public.profiles') is not null then
    grant select, insert, update on public.profiles to authenticated;
  end if;

  if to_regclass('public.profile_contacts') is not null then
    grant select, insert, update on public.profile_contacts to authenticated;
  end if;

  if to_regclass('public.organisations') is not null then
    grant select, insert, update on public.organisations to authenticated;
  end if;

  if to_regclass('public.memberships') is not null then
    grant select, insert, update, delete on public.memberships to authenticated;
  end if;

  if to_regclass('public.audit_log') is not null then
    grant select on public.audit_log to authenticated;
  end if;

  -- auth_rate_limits stays completely locked to service_role only (NO anon/authenticated access)
  if to_regclass('public.auth_rate_limits') is not null then
    revoke all on public.auth_rate_limits from anon, authenticated;
    grant select, insert, update, delete on public.auth_rate_limits to service_role;
  end if;
end
$$;

-- 4. Phase 1 MVP tables (if deployed) — public catalog read for anon; scoped CRUD for authenticated (RLS enforced)
do $$
declare
  tbl text;
  public_read_tables text[] := array['venues', 'events', 'positions', 'shifts', 'benefits'];
  auth_rw_tables text[] := array[
    'venues', 'events', 'positions', 'shifts', 'benefits', 'teams',
    'applications', 'application_history', 'offers', 'assignments',
    'channels', 'messages', 'notifications', 'attendance',
    'incidents', 'incident_history', 'payments', 'certificates'
  ];
begin
  foreach tbl in array public_read_tables loop
    if to_regclass('public.' || tbl) is not null then
      execute format('grant select on public.%I to anon', tbl);
    end if;
  end loop;

  foreach tbl in array auth_rw_tables loop
    if to_regclass('public.' || tbl) is not null then
      execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
    end if;
  end loop;
end
$$;

-- 5. Keep future public tables accessible to service_role by default
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

-- 6. Helpful indexes for hot auth/session lookups
do $$
begin
  if to_regclass('public.memberships') is not null then
    create index if not exists idx_memberships_user_id on public.memberships (user_id);
  end if;

  if to_regclass('public.auth_rate_limits') is not null then
    create index if not exists idx_auth_rate_limits_window_start on public.auth_rate_limits (window_start);
  end if;
end
$$;

-- 7. Optimize check_auth_rate_limit(): avoid DELETE table scan on every single auth request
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

  -- Clean expired buckets probabilistically (~1% of calls) instead of on every auth call
  if random() < 0.01 then
    delete from public.auth_rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max_attempts;
end;
$$;

revoke all on function public.check_auth_rate_limit(text, integer, integer) from public;
grant execute on function public.check_auth_rate_limit(text, integer, integer) to service_role;

-- 8. Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
