-- =============================================================================
-- Taskflow — Stage 4 fix: function corrections found by scripts/db-check-members.mjs
--   1. get_workspace_members: auth.users.email is varchar(255); cast to text to match
--      the function's RETURNS TABLE definition.
--   2. accept_invitation: raise EXPIRED without a now-rolled-back UPDATE (plpgsql
--      exceptions roll back writes made in the same call).
--   3. revoke_invitation: a pending invitation that is already past expires_at is
--      effectively expired and can no longer be revoked (rotate/resend still works).
-- =============================================================================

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
      case when v_is_owner or wm.user_id = v_uid then u.email::text else null::text end as email
    from public.workspace_members wm
    join public.profiles p on p.id = wm.user_id
    join auth.users u on u.id = wm.user_id
    where wm.workspace_id = p_workspace_id
    order by (wm.role = 'owner') desc, wm.joined_at asc, p.display_name asc;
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

  -- Pending rows past expires_at are treated as expired here; list/create RPCs persist
  -- the 'expired' status in their own (committing) calls.
  if v_inv.status = 'expired' or v_inv.expires_at <= now() then
    raise exception 'EXPIRED';
  end if;

  select lower(u.email::text) into v_user_email from auth.users u where u.id = v_uid;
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

create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ws uuid;
  v_status text;
  v_expires_at timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select wi.workspace_id, wi.status, wi.expires_at into v_ws, v_status, v_expires_at
  from public.workspace_invitations wi
  where wi.id = p_invitation_id
  for update;

  if v_ws is null then
    raise exception 'NOT_FOUND';
  end if;

  if not public.is_workspace_owner(v_ws) then
    raise exception 'FORBIDDEN';
  end if;

  if v_status <> 'pending' or v_expires_at <= now() then
    raise exception 'INVALID_STATE';
  end if;

  update public.workspace_invitations
  set status = 'revoked',
      revoked_at = now()
  where id = p_invitation_id;
end;
$$;

-- Privileges are unchanged (CREATE OR REPLACE keeps existing grants), restated for clarity.
revoke all on function public.get_workspace_members(uuid) from public, anon;
grant execute on function public.get_workspace_members(uuid) to authenticated;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;
revoke all on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;
