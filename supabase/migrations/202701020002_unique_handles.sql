-- Unique editable handles (@username / @agency) for volunteers and organisations
alter table public.profiles
  add column if not exists handle text unique;

alter table public.organisations
  add column if not exists handle text unique;

-- Format safeguard: lowercase letters, digits, dot, underscore (3-30 chars)
do $$ begin
  alter table public.profiles
    add constraint profiles_handle_format check (handle is null or handle ~ '^[a-z0-9._]{3,30}$');
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.organisations
    add constraint organisations_handle_format check (handle is null or handle ~ '^[a-z0-9._]{3,30}$');
exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';
