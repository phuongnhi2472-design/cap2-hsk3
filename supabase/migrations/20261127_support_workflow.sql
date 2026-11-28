-- Phản hồi khó khăn -> kế hoạch được duyệt -> đánh giá lại.
-- Giữ nguyên public.support_workflow_plans cũ (lộ trình học tập), dùng bảng riêng cho quy trình mới.
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  class_id uuid not null references public.classes(id),
  session_id uuid null,
  title text not null,
  details text not null,
  status text not null default 'WAITING' check (status in ('WAITING','ANSWERED','PLAN_NEEDED')),
  teacher_reply text,
  created_at timestamptz not null default now(),
  replied_at timestamptz
);
create table if not exists public.support_workflow_plans (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.support_requests(id),
  student_id uuid not null references public.profiles(id),
  class_id uuid not null references public.classes(id),
  teacher_id uuid not null references public.profiles(id),
  title text not null,
  baseline text not null,
  target text not null,
  activities text not null,
  review_date date not null,
  status text not null default 'PENDING_APPROVAL' check (status in ('PENDING_APPROVAL','REJECTED','ACTIVE','COMPLETED','ADJUSTMENT')),
  manager_note text,
  reviewed_result text,
  outcome text check (outcome in ('MET','NOT_MET')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  evaluated_at timestamptz
);
create table if not exists public.support_reports (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null unique references public.support_workflow_plans(id),
  student_id uuid not null references public.profiles(id),
  report text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_requests_student_idx on public.support_requests(student_id);
create index if not exists support_workflow_plans_student_idx on public.support_workflow_plans(student_id);
create index if not exists support_workflow_plans_request_idx on public.support_workflow_plans(request_id);

alter table public.support_requests enable row level security;
alter table public.support_workflow_plans enable row level security;
alter table public.support_reports enable row level security;
grant select, insert, update on public.support_requests to authenticated;
grant select, insert, update on public.support_workflow_plans to authenticated;
grant select, insert on public.support_reports to authenticated;

drop policy if exists support_requests_read on public.support_requests;
create policy support_requests_read on public.support_requests for select to authenticated
using (student_id = (select auth.uid()) or (select public.is_admin()) or exists (
  select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
));
drop policy if exists support_requests_student_insert on public.support_requests;
create policy support_requests_student_insert on public.support_requests for insert to authenticated
with check (student_id = (select auth.uid()) and status = 'WAITING' and teacher_reply is null
  and public.is_student_in_class(class_id));
drop policy if exists support_requests_staff_update on public.support_requests;
create policy support_requests_staff_update on public.support_requests for update to authenticated
using ((select public.is_admin()) or exists (
  select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
)) with check ((select public.is_admin()) or exists (
  select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
));

drop policy if exists support_workflow_plans_read on public.support_workflow_plans;
create policy support_workflow_plans_read on public.support_workflow_plans for select to authenticated
using ((student_id = (select auth.uid()) and status in ('ACTIVE','COMPLETED','ADJUSTMENT'))
  or (select public.is_admin()) or exists (
    select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
  ));
drop policy if exists support_workflow_plans_teacher_insert on public.support_workflow_plans;
create policy support_workflow_plans_teacher_insert on public.support_workflow_plans for insert to authenticated
with check (teacher_id = (select auth.uid()) and status = 'PENDING_APPROVAL'
  and exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid()))
  and exists (select 1 from public.support_requests r
    where r.id = request_id and r.student_id = student_id and r.class_id = class_id and r.status = 'PLAN_NEEDED'));
drop policy if exists support_workflow_plans_staff_update on public.support_workflow_plans;
create policy support_workflow_plans_staff_update on public.support_workflow_plans for update to authenticated
using ((select public.is_admin()) or exists (
  select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
)) with check ((select public.is_admin()) or exists (
  select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid())
));
drop policy if exists support_reports_read on public.support_reports;
create policy support_reports_read on public.support_reports for select to authenticated
using (student_id = (select auth.uid()) or (select public.is_admin()) or exists (
  select 1 from public.support_workflow_plans p join public.classes c on c.id = p.class_id
  where p.id = plan_id and c.teacher_id = (select auth.uid())
));
drop policy if exists support_reports_student_insert on public.support_reports;
create policy support_reports_student_insert on public.support_reports for insert to authenticated
with check (student_id = (select auth.uid()) and exists (
  select 1 from public.support_workflow_plans p where p.id = plan_id and p.student_id = (select auth.uid()) and p.status = 'ACTIVE'
));

-- RLS giới hạn dòng; trigger giới hạn cả bước chuyển trạng thái và trường được sửa.
create or replace function public.guard_support_request_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.student_id <> old.student_id or new.class_id <> old.class_id or new.title <> old.title
     or new.details <> old.details or new.created_at <> old.created_at then
    raise exception 'Cannot change the original support request';
  end if;
  if new.status not in ('ANSWERED','PLAN_NEEDED') or nullif(trim(new.teacher_reply), '') is null then
    raise exception 'A teacher response is required';
  end if;
  return new;
end $$;
drop trigger if exists guard_support_request on public.support_requests;
create trigger guard_support_request before update on public.support_requests
for each row execute function public.guard_support_request_update();

create or replace function public.guard_support_plan_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor_role text;
begin
  select role into actor_role from public.profiles where id = auth.uid() and is_active;
  if new.request_id <> old.request_id or new.student_id <> old.student_id
     or new.class_id <> old.class_id or new.teacher_id <> old.teacher_id then
    raise exception 'Cannot change plan ownership';
  end if;
  if actor_role = 'ADMIN' then
    if old.status <> 'PENDING_APPROVAL' or new.status not in ('ACTIVE','REJECTED') then
      raise exception 'Only pending plans can be approved or rejected';
    end if;
    if (new.title,new.baseline,new.target,new.activities,new.review_date,new.reviewed_result,new.outcome)
       is distinct from (old.title,old.baseline,old.target,old.activities,old.review_date,old.reviewed_result,old.outcome) then
      raise exception 'Manager may only decide on a plan';
    end if;
  elsif actor_role = 'TEACHER' then
    if old.status = 'REJECTED' then
      if new.status <> 'PENDING_APPROVAL' then raise exception 'Revise and resubmit rejected plan'; end if;
    elsif old.status = 'ACTIVE' then
      if new.status not in ('COMPLETED','ADJUSTMENT') then raise exception 'Evaluate active plan'; end if;
      if (new.title,new.baseline,new.target,new.activities,new.review_date)
         is distinct from (old.title,old.baseline,old.target,old.activities,old.review_date) then
        raise exception 'Cannot change an approved plan during evaluation';
      end if;
      if new.outcome is null or nullif(trim(new.reviewed_result),'') is null then
        raise exception 'Evaluation evidence and outcome are required';
      end if;
      if not exists(select 1 from public.support_reports where plan_id = old.id) then
        raise exception 'Student must report completion before evaluation';
      end if;
    else
      raise exception 'Teacher cannot approve or edit this plan';
    end if;
    if new.approved_at is distinct from old.approved_at or new.manager_note is distinct from old.manager_note then
      raise exception 'Only manager can approve';
    end if;
  else raise exception 'Not authorized to update plan';
  end if;
  return new;
end $$;
drop trigger if exists guard_support_plan on public.support_workflow_plans;
create trigger guard_support_plan before update on public.support_workflow_plans
for each row execute function public.guard_support_plan_update();
