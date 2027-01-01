-- Crewor Blog SEO & E-E-A-T Enhancements (Additive Migration)
-- Adds SEO metadata, Markdown body support, cover alt text, author, audience/city targeting,
-- canonical URL override, focus keyword note, and noindex toggle to public.blog_posts.

alter table if exists public.blog_posts
  add column if not exists focus_keyword text,
  add column if not exists seo_title text,
  add column if not exists meta_description text,
  add column if not exists cover_alt text,
  add column if not exists author_name text not null default 'Crewor Editorial Team',
  add column if not exists audience text not null default 'both',
  add column if not exists city_tag text,
  add column if not exists canonical_url text,
  add column if not exists noindex boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'blog_posts_seo_title_len'
  ) then
    alter table public.blog_posts
      add constraint blog_posts_seo_title_len
      check (seo_title is null or char_length(trim(seo_title)) <= 70);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'blog_posts_meta_desc_len'
  ) then
    alter table public.blog_posts
      add constraint blog_posts_meta_desc_len
      check (meta_description is null or char_length(trim(meta_description)) <= 180);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'blog_posts_audience_check'
  ) then
    alter table public.blog_posts
      add constraint blog_posts_audience_check
      check (audience in ('both', 'workers', 'agencies'));
  end if;
end
$$;

create index if not exists idx_blog_posts_tag_published
  on public.blog_posts (tag, published, published_at desc);
