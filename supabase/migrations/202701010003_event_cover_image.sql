-- Optional cover image URL (.webp) for event feed cards
alter table public.events
  add column if not exists cover_image_url text;
