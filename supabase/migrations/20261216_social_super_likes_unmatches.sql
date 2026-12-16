-- Applied 2026-12-16 as migration "social_super_likes_unmatches" (used by tebesa-social and tebesa-chat).
create table public.super_likes (
  sender uuid not null references public.users(id) on delete cascade,
  target uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (sender, target)
);
create index super_likes_target_idx on public.super_likes (target, created_at desc);
create index super_likes_sender_day_idx on public.super_likes (sender, created_at desc);
alter table public.super_likes enable row level security;

create table public.unmatches (
  user_a uuid not null references public.users(id) on delete cascade,
  user_b uuid not null references public.users(id) on delete cascade,
  by_user uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index unmatches_b_idx on public.unmatches (user_b);
create index unmatches_by_idx on public.unmatches (by_user);
alter table public.unmatches enable row level security;
-- Rollback: drop table public.super_likes; drop table public.unmatches;
