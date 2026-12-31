-- CREWW Extensions RLS & Safety Check Script
begin;
do $$
begin
  if to_regprocedure('public.distribute_benefit_atomic(uuid,uuid,integer,text)') is null then
    raise exception 'Missing distribute_benefit_atomic';
  end if;
  if not exists (select 1 from public.feature_flags where key = 'community_ngo' and enabled = false) then
    raise exception 'community_ngo flag must default to false';
  end if;
  if not exists (select 1 from public.feature_flags where key = 'licensed_payments' and enabled = false) then
    raise exception 'licensed_payments flag must default to false';
  end if;
end $$;
rollback;
