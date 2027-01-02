-- Grant API role access on dynamic form builder tables (RLS policies remain enforced)
grant select on public.event_form_fields to anon, authenticated;
grant insert, update, delete on public.event_form_fields to authenticated;
grant select, insert on public.application_answers to authenticated;
