-- Crewor Admin Console & Live Blogs (Additive Migration)
-- 1. Creates public.blog_posts (live blogs shown on /welcome and /blog; images stored on Cloudinary).
-- 2. Adds is_official flag on public.organisations for Crewor's own platform event listings.
-- 3. Adds least-privilege platform-admin RLS policies on organisations, events, audit_log, and blog_posts.

-- 1. Official platform flag on organisations
alter table if exists public.organisations
  add column if not exists is_official boolean not null default false;

-- 2. Live blog_posts table (replaces hardcoded src/lib/blog/posts.ts)
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 3 and 120),
  title text not null check (char_length(trim(title)) between 3 and 140),
  tag text not null default 'Updates' check (char_length(trim(tag)) between 2 and 40),
  excerpt text not null check (char_length(trim(excerpt)) between 10 and 300),
  body text[] not null default '{}'::text[],
  cover_image_url text,
  cover_image_public_id text,
  published boolean not null default true,
  published_at timestamptz not null default now(),
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_published_at
  on public.blog_posts (published, published_at desc);

drop trigger if exists blog_posts_updated_at on public.blog_posts;
create trigger blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

alter table public.blog_posts enable row level security;

drop policy if exists "blog_posts_select_published_or_admin" on public.blog_posts;
create policy "blog_posts_select_published_or_admin"
  on public.blog_posts for select
  to anon, authenticated
  using (published = true or public.is_platform_admin((select auth.uid())));

drop policy if exists "blog_posts_admin_insert" on public.blog_posts;
create policy "blog_posts_admin_insert"
  on public.blog_posts for insert
  to authenticated
  with check (public.is_platform_admin((select auth.uid())));

drop policy if exists "blog_posts_admin_update" on public.blog_posts;
create policy "blog_posts_admin_update"
  on public.blog_posts for update
  to authenticated
  using (public.is_platform_admin((select auth.uid())))
  with check (public.is_platform_admin((select auth.uid())));

drop policy if exists "blog_posts_admin_delete" on public.blog_posts;
create policy "blog_posts_admin_delete"
  on public.blog_posts for delete
  to authenticated
  using (public.is_platform_admin((select auth.uid())));

grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

-- Seed initial 3 starter blog posts so /welcome and /blog are populated immediately (idempotent)
insert into public.blog_posts (slug, title, tag, excerpt, body, published, published_at)
values
  (
    'running-event-shifts-without-whatsapp-chaos',
    'Running event shifts without WhatsApp chaos',
    'Operations',
    'How structured roles, flagged missing fields, and private event groups keep crew briefings clear.',
    array[
      'Event staffing messages often arrive half-finished across dozens of forwarded chats. Important details like dress code, reporting gate, and return transport get buried.',
      'With Crewor, agencies paste the original post once, review any missing fields that get flagged, and publish only after explicit approval.',
      'Once workers accept an offer, they enter a private event group with only the confirmed crew, assigned team leader, and agency staff.'
    ],
    true,
    now() - interval '3 days'
  ),
  (
    'why-phone-privacy-matters-in-gig-staffing',
    'Why phone privacy matters in event staffing',
    'Safety',
    'Keeping contact details private until selection protects every worker across event groups.',
    array[
      'Open group chats expose every applicant''s phone number before anyone is even shortlisted.',
      'Crewor stores contact numbers separately and enforces Row Level Security so organisers see contact details only after an applicant is selected.',
      'Workers never pay to apply, and Aadhaar numbers or copies are never collected.'
    ],
    true,
    now() - interval '2 days'
  ),
  (
    'qr-check-in-checklist-for-team-leaders',
    'A simple QR check-in checklist for event day',
    'Field Guide',
    'Prevent duplicate scans, log manual corrections cleanly, and close shift hours faster.',
    array[
      'Manual paper attendance sheets cause disputes when shift closeouts happen late at night.',
      'Unique QR passes block duplicate check-ins automatically. Whenever a team leader records a manual correction, the change and reason are logged transparently.',
      'Clear attendance records make payment approval and disputes straightforward for both workers and agencies.'
    ],
    true,
    now() - interval '1 day'
  )
on conflict (slug) do nothing;

-- 3. Admin RLS policies for managing organisations & any event
drop policy if exists "organisations_admin_select" on public.organisations;
create policy "organisations_admin_select"
  on public.organisations for select
  to authenticated
  using (public.is_platform_admin((select auth.uid())));

drop policy if exists "organisations_admin_update" on public.organisations;
create policy "organisations_admin_update"
  on public.organisations for update
  to authenticated
  using (public.is_platform_admin((select auth.uid())))
  with check (public.is_platform_admin((select auth.uid())));

drop policy if exists "events_admin_all" on public.events;
create policy "events_admin_all"
  on public.events for all
  to authenticated
  using (public.is_platform_admin((select auth.uid())))
  with check (public.is_platform_admin((select auth.uid())));

drop policy if exists "audit_log_admin_select" on public.audit_log;
create policy "audit_log_admin_select"
  on public.audit_log for select
  to authenticated
  using (public.is_platform_admin((select auth.uid())));

drop policy if exists "audit_log_admin_insert" on public.audit_log;
create policy "audit_log_admin_insert"
  on public.audit_log for insert
  to authenticated
  with check (public.is_platform_admin((select auth.uid())));

grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update on public.organisations to authenticated;
grant select, insert on public.audit_log to authenticated;

-- 4. Lock platform admin privileges strictly to verified creworadmin@gmail.com
create or replace function public.is_platform_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = check_user_id
      and p.is_admin = true
      and lower(u.email) = 'creworadmin@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

-- Revoke admin flag from every other account and grant it to creworadmin@gmail.com (if signed up).
-- Temporarily bypass trigger only for this migration statement (runtime trigger stays active).
alter table public.profiles disable trigger profiles_prevent_admin_escalation;

update public.profiles p
set is_admin = (
  exists (
    select 1
    from auth.users u
    where u.id = p.id
      and lower(u.email) = 'creworadmin@gmail.com'
  )
)
where p.is_admin = true
   or exists (
     select 1
     from auth.users u
     where u.id = p.id
       and lower(u.email) = 'creworadmin@gmail.com'
   );

alter table public.profiles enable trigger profiles_prevent_admin_escalation;
