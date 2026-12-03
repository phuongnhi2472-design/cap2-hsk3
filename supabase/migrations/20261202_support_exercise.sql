-- Run after 20261127_support_workflow.sql. Existing plans remain valid.
alter table public.support_workflow_plans
  add column if not exists task_prompt text;
alter table public.support_workflow_plans
  add column if not exists material_url text;
alter table public.support_workflow_plans
  add column if not exists material_note text;
alter table public.support_workflow_plans
  add column if not exists zoom_url text;
alter table public.support_workflow_plans
  add column if not exists zoom_at timestamptz;

-- The exercise is part of the plan submitted for approval. Only a teacher
-- revising a rejected plan may change it; approved exercises stay fixed.
create or replace function public.guard_support_exercise_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.task_prompt, new.material_url, new.material_note, new.zoom_url, new.zoom_at)
     is distinct from (old.task_prompt, old.material_url, old.material_note, old.zoom_url, old.zoom_at) then
    if old.status <> 'REJECTED' or new.status <> 'PENDING_APPROVAL'
       or not exists (
         select 1 from public.classes c
         where c.id = old.class_id and c.teacher_id = auth.uid()
       ) then
      raise exception 'Only the assigned teacher may revise rejected support activities';
    end if;
  end if;
  if new.status = 'PENDING_APPROVAL' and
     (nullif(trim(new.task_prompt), '') is null and nullif(trim(new.material_url), '') is null
      and nullif(trim(new.zoom_url), '') is null) then
    -- Do not invalidate pending plans created before this optional feature.
    if old.status = 'REJECTED' then raise exception 'Choose at least one support activity'; end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_support_exercise on public.support_workflow_plans;
create trigger guard_support_exercise before update on public.support_workflow_plans
for each row execute function public.guard_support_exercise_update();
