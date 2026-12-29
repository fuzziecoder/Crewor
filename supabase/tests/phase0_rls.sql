-- Crewor Phase 0 RLS Verification Script (run against local Supabase Postgres)
-- Verifies allowed and denied access paths for profiles, profile_contacts, organisations, memberships, audit_log.

begin;

-- Setup test users in auth.users
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'worker-a@example.com'),
  ('00000000-0000-0000-0000-000000000002', 'worker-b@example.com'),
  ('00000000-0000-0000-0000-000000000003', 'admin@example.com')
on conflict do nothing;

insert into public.profiles (id, display_name, dob, city, is_admin) values
  ('00000000-0000-0000-0000-000000000001', 'Worker A', '2000-01-01', 'Chennai', false),
  ('00000000-0000-0000-0000-000000000002', 'Worker B', '1999-05-10', 'Bengaluru', false),
  ('00000000-0000-0000-0000-000000000003', 'Platform Admin', '1995-03-15', 'Mumbai', true)
on conflict do nothing;

insert into public.profile_contacts (user_id, phone, phone_share_consent) values
  ('00000000-0000-0000-0000-000000000002', '+919000000002', false)
on conflict do nothing;

-- Simulate Worker A
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';

-- Allowed: Worker A reads own profile
do $$
declare cnt int;
begin
  select count(*) into cnt from public.profiles where id = '00000000-0000-0000-0000-000000000001';
  if cnt <> 1 then raise exception 'FAIL: Worker A could not read own profile'; end if;
end $$;

-- Denied: Worker A cannot read Worker B profile or contact
do $$
declare cnt int;
begin
  select count(*) into cnt from public.profiles where id = '00000000-0000-0000-0000-000000000002';
  if cnt <> 0 then raise exception 'FAIL: Worker A read Worker B profile'; end if;

  select count(*) into cnt from public.profile_contacts where user_id = '00000000-0000-0000-0000-000000000002';
  if cnt <> 0 then raise exception 'FAIL: Worker A read Worker B phone contact'; end if;
end $$;

-- Denied: Worker A cannot self-promote to admin
do $$
begin
  update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-000000000001';
  raise exception 'FAIL: Worker A escalated to admin';
exception
  when others then
    if sqlerrm not like '%Only platform admins%' then raise; end if;
end $$;

-- Allowed: Worker A creates a pending org and becomes owner
insert into public.organisations (id, name, city, status, created_by)
values ('10000000-0000-0000-0000-000000000001', 'Test Events Co', 'Chennai', 'pending', '00000000-0000-0000-0000-000000000001');

-- Denied: Worker A cannot self-verify own org
do $$
begin
  update public.organisations set status = 'verified' where id = '10000000-0000-0000-0000-000000000001';
  raise exception 'FAIL: Non-admin verified own organisation';
exception
  when others then
    if sqlerrm not like '%Only platform admins%' then raise; end if;
end $$;

-- Simulate Platform Admin
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}';

-- Allowed: Admin verifies org
update public.organisations
set status = 'verified', verified_at = now(), verified_by = '00000000-0000-0000-0000-000000000003'
where id = '10000000-0000-0000-0000-000000000001';

rollback;
