-- Applied 2026-12-13 as migration "admin_moderation" (additive).
alter table reports
  add column if not exists status text not null default 'open',
  add column if not exists resolved_at timestamptz,
  add column if not exists resolved_by bigint,
  add column if not exists outcome text,
  add column if not exists note text;
alter table reports drop constraint if exists reports_status_check;
alter table reports add constraint reports_status_check check (status in ('open','resolved'));
create index if not exists reports_status_created_idx on reports (status, created_at desc);
create index if not exists reports_reported_idx on reports (reported);
alter table users
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by bigint,
  add column if not exists suspended_until timestamptz,
  add column if not exists status_reason text;
alter table users drop constraint if exists users_status_check;
alter table users add constraint users_status_check check (status = any (array['active','banned','suspended']));
create table if not exists admin_audit (
  id bigserial primary key, admin_tid bigint not null, action text not null, target text, detail text,
  created_at timestamptz not null default now());
alter table admin_audit enable row level security;
create index if not exists admin_audit_created_idx on admin_audit (created_at desc);
-- Hourly job: suspensions end by themselves.
-- select cron.schedule('tebesa-end-suspensions', '7 * * * *', $$update public.users set status='active', suspended_until=null, status_reason=null where status='suspended' and suspended_until is not null and suspended_until <= now()$$);

-- Rollback:
--   select cron.unschedule('tebesa-end-suspensions');
--   drop table if exists admin_audit;
--   update users set status='active' where status='suspended';
--   alter table users drop constraint users_status_check; alter table users add constraint users_status_check check (status = any (array['active','banned']));
--   alter table reports drop column if exists status, drop column if exists resolved_at, drop column if exists resolved_by, drop column if exists outcome, drop column if exists note;
--   alter table users drop column if exists verified_at, drop column if exists verified_by, drop column if exists suspended_until, drop column if exists status_reason;
--   delete the tebesa-mod function.
