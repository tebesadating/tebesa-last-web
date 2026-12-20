-- Hidden 1-Star / 1-day plan so admins can test a real Telegram Stars payment cheaply (tebesa-mod admin_stars_test).
-- active = false: apps, rapid-processor and tebesa-card refuse inactive plans, so normal users can never buy it.
-- Rollback: delete from public.payments where plan_id = 'admin_test'; delete from public.plans where id = 'admin_test';
insert into public.plans (id, days, price_etb, price_stars, active, price_usd_cents)
values ('admin_test', 1, 1, 1, false, null)
on conflict (id) do update set days = 1, price_stars = 1, active = false;
