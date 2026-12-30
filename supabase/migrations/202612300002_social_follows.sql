-- Crewor Social Follows Migration (CRW-036)
-- Enables workers/volunteers to follow agencies, manpower agencies, and organisers,
-- and enables agencies/organisers to see followers and follow back.

create type public.social_entity_type as enum ('worker', 'agency', 'organiser', 'manpower', 'admin');

create table public.social_follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  target_type public.social_entity_type not null,
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (follower_id, target_type, target_id)
);

create index social_follows_follower_idx on public.social_follows (follower_id);
create index social_follows_target_idx on public.social_follows (target_type, target_id);

alter table public.social_follows enable row level security;

create policy "social_follows_select_authenticated"
  on public.social_follows for select
  using (auth.role() = 'authenticated');

create policy "social_follows_insert_own"
  on public.social_follows for insert
  with check (auth.uid() = follower_id);

create policy "social_follows_delete_own"
  on public.social_follows for delete
  using (auth.uid() = follower_id);
