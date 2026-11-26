-- Run once in Supabase SQL Editor. A deck's words are stored in display order.
create or replace function public.is_active_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
    where id = (select auth.uid()) and role in ('TEACHER', 'ADMIN') and is_active = true);
$$;
revoke all on function public.is_active_staff() from public;
grant execute on function public.is_active_staff() to authenticated;

create table if not exists public.vocab_decks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  chapter text not null,
  lesson_title text not null default '',
  session_id text,
  assignment_id text,
  is_published boolean not null default false,
  words jsonb not null default '[]'::jsonb check (jsonb_typeof(words) = 'array'),
  created_at date not null default current_date
);

-- SQL Editor history can be removed without dropping an existing table.
-- Bring an older vocab_decks table up to the columns used by this screen.
alter table public.vocab_decks
  add column if not exists title text not null default '',
  add column if not exists chapter text not null default '',
  add column if not exists lesson_title text not null default '',
  add column if not exists session_id text,
  add column if not exists assignment_id text,
  add column if not exists is_published boolean not null default false,
  add column if not exists words jsonb not null default '[]'::jsonb,
  add column if not exists created_at date not null default current_date;

create table if not exists public.vocab_progress (
  student_id uuid not null references auth.users(id) on delete cascade,
  deck_id uuid not null references public.vocab_decks(id) on delete cascade,
  word_id text not null,
  mastered_at timestamptz not null default now(),
  primary key (student_id, deck_id, word_id)
);

alter table public.vocab_decks enable row level security;
alter table public.vocab_progress enable row level security;

drop policy if exists "members_read_published_vocab" on public.vocab_decks;
create policy "members_read_published_vocab" on public.vocab_decks
  for select to authenticated using (is_published or public.is_active_staff());
drop policy if exists "staff_insert_vocab" on public.vocab_decks;
create policy "staff_insert_vocab" on public.vocab_decks
  for insert to authenticated with check (public.is_active_staff());
drop policy if exists "staff_update_vocab" on public.vocab_decks;
create policy "staff_update_vocab" on public.vocab_decks
  for update to authenticated using (public.is_active_staff()) with check (public.is_active_staff());
drop policy if exists "staff_delete_vocab" on public.vocab_decks;
create policy "staff_delete_vocab" on public.vocab_decks
  for delete to authenticated using (public.is_active_staff());

drop policy if exists "students_read_own_vocab_progress" on public.vocab_progress;
create policy "students_read_own_vocab_progress" on public.vocab_progress
  for select to authenticated using (student_id = (select auth.uid()));
drop policy if exists "students_save_own_vocab_progress" on public.vocab_progress;
create policy "students_save_own_vocab_progress" on public.vocab_progress
  for insert to authenticated with check (
    student_id = (select auth.uid()) and
    exists (select 1 from public.vocab_decks d where d.id = deck_id and d.is_published
      and d.words @> jsonb_build_array(jsonb_build_object('id', word_id)))
  );
