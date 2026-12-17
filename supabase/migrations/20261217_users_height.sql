-- Height on the profile (cm). Saved through tebesa-social (profile_set), read with privacy_get / heights.
-- Rollback: alter table public.users drop column height_cm;
alter table public.users add column if not exists height_cm smallint
  check (height_cm is null or height_cm between 120 and 230);
