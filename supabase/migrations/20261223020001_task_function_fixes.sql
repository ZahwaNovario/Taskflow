-- =============================================================================
-- Taskflow — Stage 5 fix from db:check: three-valued logic in update_task
-- `v_task.assignee_id = v_uid` evaluated to NULL for unassigned tasks, so the
-- FORBIDDEN branch was skipped and any workspace member could edit an
-- unassigned task they did not create. Use IS NOT DISTINCT FROM (v_uid is
-- never NULL after the UNAUTHENTICATED guard).
-- =============================================================================

create or replace function public.update_task(p_task_id uuid, p_patch jsonb)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.tasks%rowtype;
  v_old_status public.task_status;
  v_old_assignee uuid;
  v_is_owner boolean;
  v_can_assign boolean;
  v_key text;
  v_new_title text;
  v_new_description text;
  v_new_status public.task_status;
  v_new_priority public.task_priority;
  v_new_due date;
  v_new_assignee uuid;
  v_changes jsonb := '{}'::jsonb;
  v_description_changed boolean := false;
  v_meta jsonb := '{}'::jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'INVALID_INPUT';
  end if;

  -- Allowlist: anything else (created_by, workspace_id, deleted_at, ...) is rejected.
  for v_key in select jsonb_object_keys(p_patch) loop
    if v_key not in ('title', 'description', 'status', 'priority', 'due_date', 'assignee_id') then
      raise exception 'INVALID_INPUT';
    end if;
  end loop;

  select * into v_task from public.tasks t where t.id = p_task_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  -- Tasks in other workspaces are reported as NOT_FOUND (no existence leak).
  if not public.is_workspace_member(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  v_is_owner := public.is_workspace_owner(v_task.workspace_id);

  -- Trashed tasks are invisible to non-owners (no existence leak for members).
  if v_task.deleted_at is not null then
    if v_is_owner then
      raise exception 'TASK_NOT_ACTIVE';
    end if;
    raise exception 'NOT_FOUND';
  end if;

  if not (v_is_owner or v_task.created_by = v_uid or v_task.assignee_id is not distinct from v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  v_can_assign := v_is_owner or v_task.created_by = v_uid;
  if p_patch ? 'assignee_id' and not v_can_assign then
    raise exception 'FORBIDDEN';
  end if;

  v_old_status := v_task.status;
  v_old_assignee := v_task.assignee_id;
  v_new_title := v_task.title;
  v_new_description := v_task.description;
  v_new_status := v_task.status;
  v_new_priority := v_task.priority;
  v_new_due := v_task.due_date;
  v_new_assignee := v_task.assignee_id;

  if p_patch ? 'title' then
    if jsonb_typeof(p_patch -> 'title') <> 'string' then
      raise exception 'INVALID_INPUT';
    end if;
    v_new_title := btrim(p_patch ->> 'title');
    if char_length(v_new_title) < 1 or char_length(v_new_title) > 120 then
      raise exception 'INVALID_INPUT';
    end if;
  end if;

  if p_patch ? 'description' then
    if jsonb_typeof(p_patch -> 'description') <> 'string' then
      raise exception 'INVALID_INPUT';
    end if;
    v_new_description := p_patch ->> 'description';
    if char_length(v_new_description) > 5000 then
      raise exception 'INVALID_INPUT';
    end if;
  end if;

  if p_patch ? 'status' then
    if jsonb_typeof(p_patch -> 'status') <> 'string'
      or (p_patch ->> 'status') not in ('todo', 'in_progress', 'done') then
      raise exception 'INVALID_INPUT';
    end if;
    v_new_status := (p_patch ->> 'status')::public.task_status;
  end if;

  if p_patch ? 'priority' then
    if jsonb_typeof(p_patch -> 'priority') <> 'string'
      or (p_patch ->> 'priority') not in ('low', 'medium', 'high') then
      raise exception 'INVALID_INPUT';
    end if;
    v_new_priority := (p_patch ->> 'priority')::public.task_priority;
  end if;

  if p_patch ? 'due_date' then
    if jsonb_typeof(p_patch -> 'due_date') = 'null' then
      v_new_due := null;
    elsif jsonb_typeof(p_patch -> 'due_date') = 'string' then
      begin
        v_new_due := (p_patch ->> 'due_date')::date;
      exception
        when others then
          raise exception 'INVALID_INPUT';
      end;
    else
      raise exception 'INVALID_INPUT';
    end if;
  end if;

  if p_patch ? 'assignee_id' then
    if jsonb_typeof(p_patch -> 'assignee_id') = 'null' then
      v_new_assignee := null;
    elsif jsonb_typeof(p_patch -> 'assignee_id') = 'string' then
      begin
        v_new_assignee := (p_patch ->> 'assignee_id')::uuid;
      exception
        when others then
          raise exception 'INVALID_INPUT';
      end;
      if v_new_assignee is not null and not exists (
        select 1 from public.workspace_members wm
        where wm.workspace_id = v_task.workspace_id and wm.user_id = v_new_assignee
      ) then
        raise exception 'INVALID_ASSIGNEE';
      end if;
    else
      raise exception 'INVALID_INPUT';
    end if;
  end if;

  -- Diff against the locked row.
  if v_new_title <> v_task.title then
    v_changes := jsonb_set(v_changes, '{title}', jsonb_build_object('from', v_task.title, 'to', v_new_title));
  end if;
  if v_new_priority <> v_task.priority then
    v_changes := jsonb_set(v_changes, '{priority}', jsonb_build_object('from', v_task.priority::text, 'to', v_new_priority::text));
  end if;
  if v_new_due is distinct from v_task.due_date then
    v_changes := jsonb_set(v_changes, '{due_date}', jsonb_build_object('from', v_task.due_date, 'to', v_new_due));
  end if;
  v_description_changed := v_new_description <> v_task.description;

  if v_new_status = v_old_status
    and v_new_assignee is not distinct from v_old_assignee
    and v_changes = '{}'::jsonb
    and not v_description_changed then
    return v_task; -- nothing changed: no writes, no activity
  end if;

  update public.tasks t
  set title = v_new_title,
      description = v_new_description,
      status = v_new_status,
      priority = v_new_priority,
      due_date = v_new_due,
      assignee_id = v_new_assignee,
      updated_by = v_uid,
      updated_at = now()
  where t.id = v_task.id
  returning t.* into v_task;

  if v_changes <> '{}'::jsonb then
    v_meta := jsonb_set(v_meta, '{changes}', v_changes);
  end if;
  if v_description_changed then
    v_meta := jsonb_set(v_meta, '{description}', jsonb_build_object('changed', true));
  end if;
  if v_meta <> '{}'::jsonb then
    insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
    values (v_task.workspace_id, v_task.id, v_uid, 'task_updated', v_meta);
  end if;

  if v_new_status <> v_old_status then
    insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
    values (v_task.workspace_id, v_task.id, v_uid, 'status_changed',
      jsonb_build_object('from', v_old_status::text, 'to', v_new_status::text));
  end if;

  if v_new_assignee is distinct from v_old_assignee then
    insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
    values (v_task.workspace_id, v_task.id, v_uid, 'assignee_changed',
      jsonb_build_object('from_user_id', v_old_assignee, 'to_user_id', v_new_assignee));
  end if;

  return v_task;
end;
$$;
