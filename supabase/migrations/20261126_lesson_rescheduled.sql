-- Preserve a moved lesson at its original date while distinguishing it from
-- an upcoming lesson. The replacement lesson remains a separate record.
alter table public.lessons
  add column if not exists is_rescheduled boolean not null default false;
