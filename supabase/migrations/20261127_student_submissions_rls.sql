-- Cho học viên đăng nhập nộp và đọc bài làm của chính mình.
-- Không sửa quyền đọc/chấm bài hiện có của giáo viên.
alter table public.submissions enable row level security;

grant select, insert on public.submissions to authenticated;

drop policy if exists "student_insert_own_submission" on public.submissions;
create policy "student_insert_own_submission"
on public.submissions for insert to authenticated
with check (student_id = (select auth.uid()));

drop policy if exists "student_select_own_submission" on public.submissions;
create policy "student_select_own_submission"
on public.submissions for select to authenticated
using (student_id = (select auth.uid()));
