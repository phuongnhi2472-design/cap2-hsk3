-- Giữ lại giao diện phản hồi cũ: ngữ cảnh buổi học, sửa/xóa trước khi giáo viên trả lời.
alter table public.support_requests add column if not exists topic_context text;
alter table public.support_requests add column if not exists attachment_name text;

grant delete on public.support_requests to authenticated;

drop policy if exists support_requests_student_update on public.support_requests;
create policy support_requests_student_update on public.support_requests for update to authenticated
using (student_id = (select auth.uid()) and status = 'WAITING' and teacher_reply is null)
with check (student_id = (select auth.uid()) and status = 'WAITING' and teacher_reply is null);

drop policy if exists support_requests_student_delete on public.support_requests;
create policy support_requests_student_delete on public.support_requests for delete to authenticated
using (student_id = (select auth.uid()) and status = 'WAITING' and teacher_reply is null);

create or replace function public.guard_support_request_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor_role text;
begin
  if new.student_id is distinct from old.student_id or new.class_id is distinct from old.class_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Cannot change support request ownership';
  end if;
  select role into actor_role from public.profiles where id = auth.uid() and is_active;
  if actor_role = 'STUDENT' then
    if old.student_id <> auth.uid() or old.status <> 'WAITING' or old.teacher_reply is not null
       or new.status <> 'WAITING' or new.teacher_reply is not null
       or new.replied_at is distinct from old.replied_at then
      raise exception 'Student can only edit an unanswered request';
    end if;
  elsif actor_role in ('TEACHER','ADMIN') then
    if new.title is distinct from old.title or new.details is distinct from old.details
       or new.topic_context is distinct from old.topic_context
       or new.attachment_name is distinct from old.attachment_name then
      raise exception 'Staff cannot change the original question';
    end if;
    if new.status not in ('ANSWERED','PLAN_NEEDED') or nullif(trim(new.teacher_reply), '') is null then
      raise exception 'A teacher response is required';
    end if;
  else
    raise exception 'Not authorized to update support request';
  end if;
  return new;
end $$;
