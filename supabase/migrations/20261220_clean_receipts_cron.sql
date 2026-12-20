-- Daily 01:13 UTC (04:13 Addis Ababa): delete Telebirr receipt pictures 3 days after the payment was approved or rejected.
-- Pending receipts are never deleted; payment rows stay (receipt_path set to null). Work is done by tebesa-social "cron_receipts",
-- signed in with a one-time code from public.cron_nonces (same as tebesa-gold-expiry).
-- Rollback: select cron.unschedule('tebesa-clean-receipts');
select cron.schedule('tebesa-clean-receipts', '13 1 * * *', $$
  with n as (insert into public.cron_nonces (nonce) values (encode(extensions.gen_random_bytes(24), 'hex')) returning nonce)
  select net.http_post(
    url     := 'https://wisemrodjophhzcnkmst.supabase.co/functions/v1/tebesa-social',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := jsonb_build_object('action', 'cron_receipts', 'nonce', (select nonce from n)))
$$);
