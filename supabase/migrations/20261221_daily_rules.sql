-- Daily swipe / like rules for the new apps (edited in the admin panel; read by tebesa-social).
insert into public.app_settings(key, value, updated_at)
values ('rules', '{"free_swipes":20,"free_likes":8,"plus_swipes":40,"plus_likes":15}'::jsonb, now())
on conflict (key) do nothing;
-- Rollback: delete from public.app_settings where key = 'rules';
