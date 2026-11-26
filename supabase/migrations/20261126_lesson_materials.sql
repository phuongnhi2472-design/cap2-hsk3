-- Run in Supabase SQL Editor before using lesson file uploads.
create table if not exists public.lesson_materials (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  file_size text,
  file_type text not null,
  is_slide boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists lesson_materials_lesson_id_idx on public.lesson_materials(lesson_id);
alter table public.lesson_materials enable row level security;

drop policy if exists "class_members_read_lesson_materials" on public.lesson_materials;
create policy "class_members_read_lesson_materials" on public.lesson_materials
for select to authenticated using (
  exists (select 1 from public.lessons l where l.id = lesson_id)
);

drop policy if exists "teachers_manage_lesson_materials" on public.lesson_materials;
create policy "teachers_manage_lesson_materials" on public.lesson_materials
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('TEACHER', 'ADMIN')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('TEACHER', 'ADMIN')));

insert into storage.buckets (id, name, public, file_size_limit)
values ('lesson-materials', 'lesson-materials', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "teachers_upload_lesson_materials" on storage.objects;
create policy "teachers_upload_lesson_materials" on storage.objects
for insert to authenticated with check (
  bucket_id = 'lesson-materials' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('TEACHER', 'ADMIN'))
);

drop policy if exists "members_read_lesson_material_files" on storage.objects;
create policy "members_read_lesson_material_files" on storage.objects
for select to authenticated using (bucket_id = 'lesson-materials');

drop policy if exists "teachers_remove_lesson_material_files" on storage.objects;
create policy "teachers_remove_lesson_material_files" on storage.objects
for delete to authenticated using (
  bucket_id = 'lesson-materials' and
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('TEACHER', 'ADMIN'))
);
