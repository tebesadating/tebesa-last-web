-- Tiny blurred previews for the Likes tab (tebesa-social likes_preview). Service role only.
create table if not exists public.photo_blurs (url text primary key, data text not null, created_at timestamptz not null default now());
alter table public.photo_blurs enable row level security;
revoke all on public.photo_blurs from anon, authenticated;
-- Rollback: drop table public.photo_blurs;
