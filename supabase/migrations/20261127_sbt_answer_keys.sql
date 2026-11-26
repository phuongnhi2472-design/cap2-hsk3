-- One private answer key per real SBT assignment; never add it to student-readable assignments.questions.
create table if not exists public.sbt_answer_keys (
  assignment_id uuid primary key references public.assignments(id) on delete cascade,
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.sbt_answer_keys enable row level security;

-- Reuse the existing staff check from the vocabulary migration.
create or replace function public.is_active_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = (select auth.uid()) and role in ('TEACHER', 'ADMIN') and is_active = true);
$$;
revoke all on function public.is_active_staff() from public;
grant execute on function public.is_active_staff() to authenticated;

drop policy if exists "staff_read_sbt_keys" on public.sbt_answer_keys;
create policy "staff_read_sbt_keys" on public.sbt_answer_keys
  for select to authenticated using (public.is_active_staff());
drop policy if exists "staff_insert_sbt_keys" on public.sbt_answer_keys;
create policy "staff_insert_sbt_keys" on public.sbt_answer_keys
  for insert to authenticated with check (public.is_active_staff());
drop policy if exists "staff_update_sbt_keys" on public.sbt_answer_keys;
create policy "staff_update_sbt_keys" on public.sbt_answer_keys
  for update to authenticated using (public.is_active_staff()) with check (public.is_active_staff());
