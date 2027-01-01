-- Optional gender-specific spot counts on positions (requires stated reason per AGENTS.md)
alter table public.positions
  add column if not exists male_headcount integer check (male_headcount is null or male_headcount >= 0),
  add column if not exists female_headcount integer check (female_headcount is null or female_headcount >= 0);
