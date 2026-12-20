-- Automatic Telebirr approval: the limit is now "once the person's previous automatic plan has run out"
-- (was: one per person every 3 days). Daily buyers can renew every day; weekly/monthly when their plan ends.
-- A receipt sent while an automatic plan is still running waits for an admin, so fake receipts can't stack Plus.
-- Rollback: re-run 20261220_telebirr_auto_approve.sql (3-day rule).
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
  if exists (select 1 from payments p join plans pl on pl.id = p.plan_id
             where p.user_id = new.user_id and p.id <> new.id and p.note like 'auto-approved%'
               and p.reviewed_at + make_interval(days => pl.days) > now()) then return new; end if;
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
