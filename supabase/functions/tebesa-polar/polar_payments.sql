-- Lets the payments table record Polar card payments (additive: existing rows and apps are unaffected).
-- Rollback:
--   alter table payments drop constraint payments_method_check, add constraint payments_method_check check (method in ('telebirr','stars'));
--   alter table payments drop constraint payments_currency_check, add constraint payments_currency_check check (currency in ('ETB','XTR'));
--   drop index if exists payments_provider_charge_id_key;
alter table payments drop constraint payments_method_check,
  add constraint payments_method_check check (method in ('telebirr', 'stars', 'polar'));
alter table payments drop constraint payments_currency_check,
  add constraint payments_currency_check check (currency in ('ETB', 'XTR', 'USD'));
-- One Polar order can give Plus only once, even if Polar delivers the webhook twice at the same moment.
create unique index if not exists payments_provider_charge_id_key on payments (provider_charge_id) where provider_charge_id is not null;
