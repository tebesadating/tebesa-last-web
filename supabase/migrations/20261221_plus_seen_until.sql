-- "You got Tebesa Plus" pop-up shown once per purchase on any device (tebesa-social plus_popup).
alter table public.users add column if not exists plus_seen_until timestamptz;
-- People who already have Plus today count as celebrated, so the pop-up only comes for the next purchase.
update public.users u set plus_seen_until = s.expires_at
  from public.subscriptions s where s.user_id = u.id and s.expires_at > now();
-- Rollback: alter table public.users drop column plus_seen_until;
