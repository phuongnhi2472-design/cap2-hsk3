-- Run in Supabase SQL Editor before trying image/video submissions.
insert into storage.buckets (id, name, public, file_size_limit)
values ('homework-files', 'homework-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "students_upload_own_homework_files" on storage.objects;
create policy "students_upload_own_homework_files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'homework-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "students_and_teachers_read_homework_files" on storage.objects;
create policy "students_and_teachers_read_homework_files"
on storage.objects for select to authenticated
using (
  bucket_id = 'homework-files'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_active
        and p.role in ('TEACHER', 'ADMIN')
    )
  )
);

drop policy if exists "students_remove_own_homework_files" on storage.objects;
create policy "students_remove_own_homework_files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'homework-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
