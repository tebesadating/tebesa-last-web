-- Owner switch: approve Telebirr receipts automatically (Plus at once). The owner looks at the receipts later in
-- Payments -> Approved (pictures are kept 3 days). Off by default. Switched in the admin panel (tebesa-mod admin_auto_set).
-- Works for every app (bot, web, Android, old app) because it runs in the database when a receipt payment is saved.
-- Limit: one automatic approval per person every 3 days; a second receipt within 3 days waits for an admin as before.
-- Rollback: drop trigger payments_telebirr_auto on public.payments; drop function public.telebirr_auto_approve(); drop table public.app_settings;
-- (Applied 2026-12-20 as migration "telebirr_auto_approve"; full text is in Supabase supabase_migrations.)

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by bigint
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings (key, value) values ('telebirr_auto_approve', 'false'::jsonb) on conflict (key) do nothing;

create or replace function public.telebirr_auto_approve() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_on boolean;
  plan_days int;
  cur timestamptz;
  new_until timestamptz;
begin
  if new.method <> 'telebirr' or new.status <> 'pending' then return new; end if;
  select coalesce((value #>> '{}')::boolean, false) into is_on from app_settings where key = 'telebirr_auto_approve';
  if not coalesce(is_on, false) then return new; end if;
  if exists (select 1 from payments p where p.user_id = new.user_id and p.id <> new.id
             and p.note like 'auto-approved%' and p.reviewed_at > now() - interval '3 days') then return new; end if;
  select days into plan_days from plans where id = new.plan_id;
  if plan_days is null then return new; end if;
  select expires_at into cur from subscriptions where user_id = new.user_id;
  new_until := greatest(coalesce(cur, now()), now()) + make_interval(days => plan_days);
  insert into subscriptions (user_id, expires_at, reminded, expired_notified)
    values (new.user_id, new_until, false, false)
    on conflict (user_id) do update set expires_at = excluded.expires_at, reminded = false, expired_notified = false;
  update payments set status = 'approved', reviewed_at = now(), note = 'auto-approved' where id = new.id;
  insert into notifications (user_id, type, body, read)
    values (new.user_id, 'gold', '🌟 Tebesa Plus is active until ' || to_char(new_until at time zone 'Africa/Addis_Ababa', 'YYYY-MM-DD') || '. Enjoy!', false);
  return new;
end $$;
revoke all on function public.telebirr_auto_approve() from public, anon, authenticated;

drop trigger if exists payments_telebirr_auto on public.payments;
create trigger payments_telebirr_auto after insert on public.payments
  for each row execute function public.telebirr_auto_approve();
