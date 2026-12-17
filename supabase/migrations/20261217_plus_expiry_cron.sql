-- Applied 2026-12-17 as "plus_expiry_cron_nonce" + "plus_expiry_cron_use_social".
-- The old job read Vault secret "cron_secret", which never existed, so it never ran. Now it signs in with a one-time code.
create table if not exists public.cron_nonces (nonce text primary key, created_at timestamptz not null default now());
alter table public.cron_nonces enable row level security;
revoke all on public.cron_nonces from anon, authenticated;
select cron.schedule('tebesa-gold-expiry', '0 6 * * *', $job$
  with n as (insert into public.cron_nonces (nonce) values (encode(extensions.gen_random_bytes(24), 'hex')) returning nonce)
  select net.http_post(
    url     := 'https://wisemrodjophhzcnkmst.supabase.co/functions/v1/tebesa-social',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := jsonb_build_object('action', 'cron_expiry', 'nonce', (select nonce from n)))
$job$);
-- Rollback: point the job back at rapid-processor cron_expiry (needs Vault cron_secret = edge CRON_SECRET), drop table public.cron_nonces.
