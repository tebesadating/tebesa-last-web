-- Instant Android notifications (FCM). Phones register a token with tebesa-push; when a message or a notice
-- (like, match, Plus news) is saved for a user who has a token, the database asks tebesa-push to wake that phone.
-- Old app (rapid-processor) is not changed. A failure here never blocks the insert.
create table if not exists public.push_tokens (
  token      text primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user on public.push_tokens(user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

create or replace function public.push_wake(uid uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare n text;
begin
  if uid is null or not exists (select 1 from public.push_tokens where user_id = uid) then return; end if;
  insert into public.cron_nonces (nonce) values (encode(extensions.gen_random_bytes(24), 'hex')) returning nonce into n;
  perform net.http_post(
    url     := 'https://wisemrodjophhzcnkmst.supabase.co/functions/v1/tebesa-push',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := jsonb_build_object('action', 'wake', 'nonce', n, 'user', uid));
exception when others then
  raise warning 'push_wake failed: %', sqlerrm;
end $$;
revoke all on function public.push_wake(uuid) from public, anon, authenticated;

create or replace function public.push_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.push_wake(new.recipient); return new; end $$;

create or replace function public.push_on_notification() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.push_wake(new.user_id); return new; end $$;

drop trigger if exists messages_push on public.messages;
create trigger messages_push after insert on public.messages for each row execute function public.push_on_message();
drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications for each row execute function public.push_on_notification();

-- Rollback: drop trigger messages_push on public.messages; drop trigger notifications_push on public.notifications;
--           drop function public.push_on_message(), public.push_on_notification(), public.push_wake(uuid); drop table public.push_tokens;
