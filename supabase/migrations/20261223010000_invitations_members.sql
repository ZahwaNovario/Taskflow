-- =============================================================================
-- Taskflow — Stage 4: member management & invitations
-- Matches docs/data-model.md §4.4, §5, §6 (invitation + membership RPCs) and
-- docs/permissions.md (owner-only invitation and member management).
--
-- Notes:
--   * workspace_invitations has RLS enabled with NO policies and no table grants:
--     every read/write goes through the SECURITY DEFINER RPCs below.
--   * Only the SHA-256 hash (hex) of the raw 32-byte token is stored.
--   * remove_workspace_member unassigns tasks in Stage 5 (when public.tasks exists);
--     until then there are no tasks to unassign.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Table
-- -----------------------------------------------------------------------------
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role text not null default 'member',
  token_hash text not null,
  status text not null default 'pending',
  invited_by uuid not null references public.profiles (id),
  accepted_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  constraint workspace_invitations_email_check check (
    char_length(email) between 3 and 254
    and email = lower(email)
    and position('@' in email) > 1
  ),
  constraint workspace_invitations_role_check check (role = 'member'),
  constraint workspace_invitations_token_hash_check check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint workspace_invitations_status_check check (status in ('pending', 'accepted', 'revoked', 'expired')),
  constraint workspace_invitations_expiry_check check (expires_at > created_at),
  constraint workspace_invitations_accepted_consistent check (
    (status = 'accepted') = (accepted_at is not null)
    and (accepted_by is not null) = (accepted_at is not null)
  ),
  constraint workspace_invitations_revoked_consistent check (
    (status = 'revoked') = (revoked_at is not null)
  ),
  constraint workspace_invitations_pending_clean check (
    status not in ('pending', 'expired') or (accepted_at is null and revoked_at is null)
  ),
  constraint workspace_invitations_token_hash_unique unique (token_hash)
);

-- One pending invitation per email per workspace.
create unique index workspace_invitations_pending_email_idx
  on public.workspace_invitations (workspace_id, email)
  where status = 'pending';

-- Lookup by invited email (accept / future checks).
create index workspace_invitations_email_idx on public.workspace_invitations (email);

-- List pending invitations for a workspace.
create index workspace_invitations_workspace_idx on public.workspace_invitations (workspace_id);

alter table public.workspace_invitations enable row level security;

revoke all on table public.workspace_invitations from public, anon, authenticated;
grant all on table public.workspace_invitations to service_role;

-- -----------------------------------------------------------------------------
-- 2. Internal helpers
-- -----------------------------------------------------------------------------
create or replace function public.expire_stale_invitations(p_workspace_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.workspace_invitations
  set status = 'expired'
  where workspace_id = p_workspace_id
    and status = 'pending'
    and expires_at <= now();
$$;

-- -----------------------------------------------------------------------------
-- 3. RPCs — read
-- -----------------------------------------------------------------------------
create or replace function public.get_workspace_members(p_workspace_id uuid)
returns table (
  user_id uuid,
  display_name text,
  role text,
  joined_at timestamptz,
  email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_is_owner boolean;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if not public.is_workspace_member(p_workspace_id) then
    raise exception 'FORBIDDEN';
  end if;

  v_is_owner := public.is_workspace_owner(p_workspace_id);

  return query
    select
      wm.user_id,
      p.display_name,
      wm.role,
      wm.joined_at,
      case when v_is_owner or wm.user_id = v_uid then u.email else null end as email
    from public.workspace_members wm
    join public.profiles p on p.id = wm.user_id
    join auth.users u on u.id = wm.user_id
    where wm.workspace_id = p_workspace_id
    order by (wm.role = 'owner') desc, wm.joined_at asc, p.display_name asc;
end;
$$;

create or replace function public.list_workspace_invitations(p_workspace_id uuid)
returns table (
  id uuid,
  email text,
  role text,
  status text,
  invited_by uuid,
  invited_by_name text,
  created_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if not public.is_workspace_owner(p_workspace_id) then
    raise exception 'FORBIDDEN';
  end if;

  perform public.expire_stale_invitations(p_workspace_id);

  return query
    select
      wi.id,
      wi.email,
      wi.role,
      wi.status,
      wi.invited_by,
      p.display_name as invited_by_name,
      wi.created_at,
      wi.expires_at
    from public.workspace_invitations wi
    join public.profiles p on p.id = wi.invited_by
    where wi.workspace_id = p_workspace_id
      and wi.status in ('pending', 'expired')
    order by wi.created_at desc;
end;
$$;

create or replace function public.get_invitation_preview(p_token text)
returns table (
  workspace_name text,
  email text,
  inviter_name text,
  status text,
  expires_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  if p_token is null or char_length(p_token) < 20 then
    raise exception 'NOT_FOUND';
  end if;

  v_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  return query
    select
      w.name as workspace_name,
      wi.email,
      p.display_name as inviter_name,
      case when wi.status = 'pending' and wi.expires_at <= now() then 'expired' else wi.status end as status,
      wi.expires_at
    from public.workspace_invitations wi
    join public.workspaces w on w.id = wi.workspace_id
    join public.profiles p on p.id = wi.invited_by
    where wi.token_hash = v_hash;

  if not found then
    raise exception 'NOT_FOUND';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. RPCs — owner mutations
-- -----------------------------------------------------------------------------
create or replace function public.create_invitation(
  p_workspace_id uuid,
  p_email text,
  p_token_hash text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if not public.is_workspace_owner(p_workspace_id) then
    raise exception 'FORBIDDEN';
  end if;

  if char_length(v_email) < 3 or char_length(v_email) > 254 or position('@' in v_email) <= 1 or v_email ~ '\s' then
    raise exception 'INVALID_INPUT';
  end if;

  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_INPUT';
  end if;

  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'INVALID_INPUT';
  end if;

  if exists (
    select 1
    from public.workspace_members wm
    join auth.users u on u.id = wm.user_id
    where wm.workspace_id = p_workspace_id
      and lower(u.email) = v_email
  ) then
    raise exception 'ALREADY_MEMBER';
  end if;

  perform public.expire_stale_invitations(p_workspace_id);

  if exists (
    select 1 from public.workspace_invitations wi
    where wi.workspace_id = p_workspace_id and wi.email = v_email and wi.status = 'pending'
  ) then
    raise exception 'ALREADY_PENDING';
  end if;

  insert into public.workspace_invitations (workspace_id, email, invited_by, token_hash, expires_at)
  values (p_workspace_id, v_email, v_uid, p_token_hash, p_expires_at)
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'ALREADY_PENDING';
end;
$$;

create or replace function public.rotate_invitation_token(
  p_invitation_id uuid,
  p_token_hash text,
  p_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ws uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select wi.workspace_id into v_ws from public.workspace_invitations wi where wi.id = p_invitation_id;
  if v_ws is null then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_owner(v_ws) then
    raise exception 'FORBIDDEN';
  end if;

  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_INPUT';
  end if;

  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'INVALID_INPUT';
  end if;

  update public.workspace_invitations
  set token_hash = p_token_hash,
      expires_at = p_expires_at,
      status = 'pending',
      revoked_at = null,
      accepted_at = null,
      accepted_by = null
  where id = p_invitation_id
    and status in ('pending', 'expired');

  if not found then
    raise exception 'INVALID_STATE';
  end if;
exception
  when unique_violation then
    raise exception 'ALREADY_PENDING';
end;
$$;

create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ws uuid;
  v_status text;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select wi.workspace_id, wi.status into v_ws, v_status
  from public.workspace_invitations wi
  where wi.id = p_invitation_id
  for update;

  if v_ws is null then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_owner(v_ws) then
    raise exception 'FORBIDDEN';
  end if;

  if v_status <> 'pending' then
    raise exception 'INVALID_STATE';
  end if;

  update public.workspace_invitations
  set status = 'revoked',
      revoked_at = now()
  where id = p_invitation_id;
end;
$$;

create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_hash text;
  v_inv public.workspace_invitations%rowtype;
  v_user_email text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if p_token is null or char_length(p_token) < 20 then
    raise exception 'NOT_FOUND';
  end if;

  v_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  select * into v_inv from public.workspace_invitations wi where wi.token_hash = v_hash for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if v_inv.status = 'accepted' then
    raise exception 'ALREADY_ACCEPTED';
  end if;

  if v_inv.status = 'revoked' then
    raise exception 'INVALID_STATE';
  end if;

  if v_inv.status = 'expired' or v_inv.expires_at <= now() then
    update public.workspace_invitations set status = 'expired' where id = v_inv.id and status = 'pending';
    raise exception 'EXPIRED';
  end if;

  select lower(u.email) into v_user_email from auth.users u where u.id = v_uid;
  if v_user_email is null or v_user_email <> v_inv.email then
    raise exception 'EMAIL_MISMATCH';
  end if;

  if exists (select 1 from public.workspace_members wm where wm.user_id = v_uid) then
    raise exception 'ALREADY_IN_WORKSPACE';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role, invited_by)
  values (v_inv.workspace_id, v_uid, 'member', v_inv.invited_by);

  update public.workspace_invitations
  set status = 'accepted',
      accepted_by = v_uid,
      accepted_at = now()
  where id = v_inv.id;

  return v_inv.workspace_id;
exception
  when unique_violation then
    raise exception 'ALREADY_IN_WORKSPACE';
end;
$$;

create or replace function public.remove_workspace_member(p_workspace_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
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

  -- Stage 5: once public.tasks exists, unassign the member's active + trashed tasks here
  -- and record an assignee_changed activity entry before deleting the membership.
  delete from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Function privileges
-- -----------------------------------------------------------------------------
revoke all on function public.expire_stale_invitations(uuid) from public, anon, authenticated;

revoke all on function public.get_workspace_members(uuid) from public, anon;
revoke all on function public.list_workspace_invitations(uuid) from public, anon;
revoke all on function public.create_invitation(uuid, text, text, timestamptz) from public, anon;
revoke all on function public.rotate_invitation_token(uuid, text, timestamptz) from public, anon;
revoke all on function public.revoke_invitation(uuid) from public, anon;
revoke all on function public.accept_invitation(text) from public, anon;
revoke all on function public.remove_workspace_member(uuid, uuid) from public, anon;

grant execute on function public.get_workspace_members(uuid) to authenticated;
grant execute on function public.list_workspace_invitations(uuid) to authenticated;
grant execute on function public.create_invitation(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.rotate_invitation_token(uuid, text, timestamptz) to authenticated;
grant execute on function public.revoke_invitation(uuid) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;

-- The invitation preview is the only RPC that anonymous visitors may call.
revoke all on function public.get_invitation_preview(text) from public;
grant execute on function public.get_invitation_preview(text) to anon, authenticated;
