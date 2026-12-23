-- =============================================================================
-- Taskflow — Stage 5: tasks, activity log, RBAC RPCs
-- Matches docs/data-model.md §3, §4.5, §4.6, §5, §6, §7 and docs/permissions.md
-- (PERM-01..27, PERM-36..38). Every mutation goes through a SECURITY DEFINER RPC;
-- `authenticated` only gets RLS-filtered SELECT on tasks and task_activities.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
create type public.task_status as enum ('todo', 'in_progress', 'done');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.task_activity_action as enum (
  'task_created',
  'task_updated',
  'status_changed',
  'assignee_changed',
  'task_deleted',
  'task_restored'
);

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  description text not null default '',
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid,
  due_date date,
  created_by uuid not null references public.profiles (id),
  updated_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.profiles (id),
  constraint tasks_title_check check (char_length(btrim(title)) between 1 and 120),
  constraint tasks_description_check check (char_length(description) <= 5000),
  constraint tasks_deleted_consistent check ((deleted_at is null) = (deleted_by is null)),
  -- The assignee must be an active member of the same workspace (NULL always passes).
  constraint tasks_assignee_member_fk foreign key (workspace_id, assignee_id)
    references public.workspace_members (workspace_id, user_id) on delete restrict
);

create index tasks_workspace_active_idx on public.tasks (workspace_id, updated_at desc) where deleted_at is null;
create index tasks_workspace_status_due_idx on public.tasks (workspace_id, status, due_date) where deleted_at is null;
create index tasks_workspace_creator_idx on public.tasks (workspace_id, created_by) where deleted_at is null;
-- Intentionally not partial: keeps the FK check on member removal indexed, including trashed tasks.
create index tasks_assignee_idx on public.tasks (workspace_id, assignee_id);
create index tasks_workspace_trash_idx on public.tasks (workspace_id, deleted_at desc) where deleted_at is not null;

create table public.task_activities (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  actor_id uuid not null references public.profiles (id),
  action public.task_activity_action not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint task_activities_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create index task_activities_task_idx on public.task_activities (task_id, created_at desc, id desc);
create index task_activities_workspace_idx on public.task_activities (workspace_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Row Level Security
-- -----------------------------------------------------------------------------
alter table public.tasks enable row level security;
alter table public.task_activities enable row level security;

-- Owner sees active + trashed tasks; members see active tasks only.
create policy tasks_select_visible
  on public.tasks
  for select
  to authenticated
  using (
    public.is_workspace_owner(workspace_id)
    or (public.is_workspace_member(workspace_id) and deleted_at is null)
  );

-- Activity of an active task is visible to members; Trash activity is owner-only.
create policy task_activities_select_visible
  on public.task_activities
  for select
  to authenticated
  using (
    public.is_workspace_owner(workspace_id)
    or (
      public.is_workspace_member(workspace_id)
      and exists (
        select 1
        from public.tasks t
        where t.id = task_activities.task_id
          and t.deleted_at is null
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Table privileges — SELECT only for authenticated; append-only activity
-- -----------------------------------------------------------------------------
revoke all on table public.tasks from public, anon, authenticated;
revoke all on table public.task_activities from public, anon, authenticated;

grant select on table public.tasks to authenticated;
grant select on table public.task_activities to authenticated;

grant all on table public.tasks to service_role;
grant all on table public.task_activities to service_role;
grant usage, select on sequence public.task_activities_id_seq to service_role;

-- -----------------------------------------------------------------------------
-- 5. RPCs
-- -----------------------------------------------------------------------------
create or replace function public.create_task(
  p_title text,
  p_description text default '',
  p_status public.task_status default 'todo',
  p_priority public.task_priority default 'medium',
  p_assignee_id uuid default null,
  p_due_date date default null
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ws uuid;
  v_title text := btrim(coalesce(p_title, ''));
  v_description text := coalesce(p_description, '');
  v_task public.tasks%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select wm.workspace_id into v_ws from public.workspace_members wm where wm.user_id = v_uid;
  if v_ws is null then
    raise exception 'NOT_IN_WORKSPACE';
  end if;

  if char_length(v_title) < 1 or char_length(v_title) > 120 then
    raise exception 'INVALID_INPUT';
  end if;

  if char_length(v_description) > 5000 then
    raise exception 'INVALID_INPUT';
  end if;

  if p_status is null or p_priority is null then
    raise exception 'INVALID_INPUT';
  end if;

  if p_assignee_id is not null and not exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = v_ws and wm.user_id = p_assignee_id
  ) then
    raise exception 'INVALID_ASSIGNEE';
  end if;

  insert into public.tasks (workspace_id, title, description, status, priority, assignee_id, due_date, created_by, updated_by)
  values (v_ws, v_title, v_description, p_status, p_priority, p_assignee_id, p_due_date, v_uid, v_uid)
  returning * into v_task;

  insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
  values (v_task.workspace_id, v_task.id, v_uid, 'task_created', jsonb_build_object('title', v_title));

  if p_assignee_id is not null then
    insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
    values (v_task.workspace_id, v_task.id, v_uid, 'assignee_changed',
      jsonb_build_object('from_user_id', null, 'to_user_id', p_assignee_id));
  end if;

  return v_task;
end;
$$;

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

  if not (v_is_owner or v_task.created_by = v_uid or v_task.assignee_id = v_uid) then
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

create or replace function public.delete_task(p_task_id uuid)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.tasks%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_task from public.tasks t where t.id = p_task_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_member(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  if v_task.deleted_at is not null then
    if public.is_workspace_owner(v_task.workspace_id) then
      raise exception 'TASK_NOT_ACTIVE';
    end if;
    raise exception 'NOT_FOUND';
  end if;

  if not (public.is_workspace_owner(v_task.workspace_id) or v_task.created_by = v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  update public.tasks t
  set deleted_at = now(),
      deleted_by = v_uid,
      updated_by = v_uid,
      updated_at = now()
  where t.id = v_task.id
  returning t.* into v_task;

  insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
  values (v_task.workspace_id, v_task.id, v_uid, 'task_deleted', '{}'::jsonb);

  return v_task;
end;
$$;

create or replace function public.restore_task(p_task_id uuid)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.tasks%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_task from public.tasks t where t.id = p_task_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_member(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_owner(v_task.workspace_id) then
    if v_task.deleted_at is not null then
      raise exception 'NOT_FOUND';
    end if;
    raise exception 'FORBIDDEN';
  end if;

  if v_task.deleted_at is null then
    raise exception 'TASK_NOT_DELETED';
  end if;

  update public.tasks t
  set deleted_at = null,
      deleted_by = null,
      updated_by = v_uid,
      updated_at = now()
  where t.id = v_task.id
  returning t.* into v_task;

  insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
  values (v_task.workspace_id, v_task.id, v_uid, 'task_restored', '{}'::jsonb);

  return v_task;
end;
$$;

create or replace function public.permanently_delete_task(p_task_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.tasks%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select * into v_task from public.tasks t where t.id = p_task_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_member(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_owner(v_task.workspace_id) then
    if v_task.deleted_at is not null then
      raise exception 'NOT_FOUND';
    end if;
    raise exception 'FORBIDDEN';
  end if;

  -- Must go through Trash first (PERM-20).
  if v_task.deleted_at is null then
    raise exception 'TASK_NOT_DELETED';
  end if;

  delete from public.tasks t where t.id = v_task.id; -- task_activities cascade
end;
$$;

create or replace function public.list_task_activities(
  p_task_id uuid,
  p_before_id bigint default null,
  p_limit int default 30
)
returns table (
  id bigint,
  actor_id uuid,
  actor_name text,
  action public.task_activity_action,
  metadata jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.tasks%rowtype;
  v_limit int := coalesce(p_limit, 30);
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if v_limit < 1 or v_limit > 30 then
    raise exception 'INVALID_INPUT';
  end if;

  select * into v_task from public.tasks t where t.id = p_task_id;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_member(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  -- Active task: any member. Trash: owner only (others get NOT_FOUND).
  if v_task.deleted_at is not null and not public.is_workspace_owner(v_task.workspace_id) then
    raise exception 'NOT_FOUND';
  end if;

  return query
    select a.id, a.actor_id, p.display_name, a.action, a.metadata, a.created_at
    from public.task_activities a
    join public.profiles p on p.id = a.actor_id
    where a.task_id = p_task_id
      and (p_before_id is null or a.id < p_before_id)
    order by a.id desc
    limit v_limit;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. Replace remove_workspace_member: unassign active + trashed tasks first
--    (docs/permissions.md §4.1, PERM-23; ADR-14 follow-up from Stage 4)
-- -----------------------------------------------------------------------------
create or replace function public.remove_workspace_member(p_workspace_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_task_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if not public.is_workspace_owner(p_workspace_id) then
    raise exception 'FORBIDDEN';
  end if;

  if p_user_id = v_uid then
    raise exception 'INVALID_INPUT';
  end if;

  select wm.role into v_role
  from public.workspace_members wm
  where wm.workspace_id = p_workspace_id and wm.user_id = p_user_id;

  if v_role is null then
    raise exception 'NOT_FOUND';
  end if;

  if v_role = 'owner' then
    raise exception 'INVALID_INPUT';
  end if;

  -- Unassign every active and trashed task assigned to the removed member and log it.
  for v_task_id in
    select t.id
    from public.tasks t
    where t.workspace_id = p_workspace_id
      and t.assignee_id = p_user_id
    for update
  loop
    update public.tasks t
    set assignee_id = null,
        updated_by = v_uid,
        updated_at = now()
    where t.id = v_task_id;

    insert into public.task_activities (workspace_id, task_id, actor_id, action, metadata)
    values (p_workspace_id, v_task_id, v_uid, 'assignee_changed',
      jsonb_build_object('from_user_id', p_user_id, 'to_user_id', null));
  end loop;

  delete from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. Function privileges
-- -----------------------------------------------------------------------------
revoke all on function public.create_task(text, text, public.task_status, public.task_priority, uuid, date) from public, anon;
revoke all on function public.update_task(uuid, jsonb) from public, anon;
revoke all on function public.delete_task(uuid) from public, anon;
revoke all on function public.restore_task(uuid) from public, anon;
revoke all on function public.permanently_delete_task(uuid) from public, anon;
revoke all on function public.list_task_activities(uuid, bigint, int) from public, anon;
revoke all on function public.remove_workspace_member(uuid, uuid) from public, anon;

grant execute on function public.create_task(text, text, public.task_status, public.task_priority, uuid, date) to authenticated;
grant execute on function public.update_task(uuid, jsonb) to authenticated;
grant execute on function public.delete_task(uuid) to authenticated;
grant execute on function public.restore_task(uuid) to authenticated;
grant execute on function public.permanently_delete_task(uuid) to authenticated;
grant execute on function public.list_task_activities(uuid, bigint, int) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;
