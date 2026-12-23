-- =============================================================================
-- Taskflow — Stage 3: identity, workspace & membership foundation
-- Matches docs/data-model.md §3–§6 and docs/permissions.md.
--
-- Rules enforced here:
--   * All app tables live in `public`; RLS is on everywhere.
--   * anon/authenticated get SELECT only on rows RLS allows; no direct DML.
--   * Mutations go through SECURITY DEFINER RPCs with a fixed search_path.
--   * One account belongs to at most one workspace in the MVP.
--   * A workspace has exactly one owner.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  locale text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_check check (char_length(btrim(display_name)) between 1 and 80),
  constraint profiles_locale_check check (locale in ('en', 'id'))
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_name_check check (char_length(btrim(name)) between 1 and 80)
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null,
  invited_by uuid references public.profiles (id),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  constraint workspace_members_role_check check (role in ('owner', 'member')),
  -- MVP: one account belongs to one workspace. Dropped in Phase 2 for multi-workspace.
  constraint workspace_members_user_unique unique (user_id)
);

-- Exactly one owner per workspace.
create unique index workspace_members_one_owner_idx
  on public.workspace_members (workspace_id)
  where role = 'owner';

-- Member directory lookups per workspace.
create index workspace_members_workspace_idx
  on public.workspace_members (workspace_id);

-- -----------------------------------------------------------------------------
-- 2. Helper functions (RLS + triggers)
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if v_name is null then
    v_name := nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), '');
  end if;
  v_name := left(coalesce(v_name, 'Member'), 80);

  insert into public.profiles (id, display_name, locale)
  values (new.id, v_name, 'en')
  on conflict (id) do nothing;

  return new;
end;
$$;

-- RLS helpers are SECURITY DEFINER so policies on workspace_members never recurse.
create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_owner(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
      and wm.role = 'owner'
  );
$$;

create or replace function public.shares_workspace_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members me
    join public.workspace_members other on other.workspace_id = me.workspace_id
    where me.user_id = (select auth.uid())
      and other.user_id = p_user_id
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

-- profiles: yourself, or someone who shares a workspace with you.
create policy profiles_select_self_or_shared
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or public.shares_workspace_with(id));

-- workspaces: members only.
create policy workspaces_select_member
  on public.workspaces
  for select
  to authenticated
  using (public.is_workspace_member(id));

-- workspace_members: members of the same workspace only.
create policy workspace_members_select_member
  on public.workspace_members
  for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

-- -----------------------------------------------------------------------------
-- 5. Table privileges — SELECT only for authenticated; nothing for anon
-- -----------------------------------------------------------------------------
revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.workspaces from public, anon, authenticated;
revoke all on table public.workspace_members from public, anon, authenticated;

grant select on table public.profiles to authenticated;
grant select on table public.workspaces to authenticated;
grant select on table public.workspace_members to authenticated;

-- service_role (server-side scripts only) keeps full access, bypassing RLS.
grant all on table public.profiles to service_role;
grant all on table public.workspaces to service_role;
grant all on table public.workspace_members to service_role;

-- -----------------------------------------------------------------------------
-- 6. RPCs — the only mutation path
-- -----------------------------------------------------------------------------
create or replace function public.create_workspace(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_workspace_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'INVALID_INPUT';
  end if;

  if exists (select 1 from public.workspace_members wm where wm.user_id = v_uid) then
    raise exception 'ALREADY_IN_WORKSPACE';
  end if;

  insert into public.workspaces (name, created_by)
  values (v_name, v_uid)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, v_uid, 'owner');

  return v_workspace_id;
exception
  when unique_violation then
    raise exception 'ALREADY_IN_WORKSPACE';
end;
$$;

create or replace function public.update_workspace(p_workspace_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'INVALID_INPUT';
  end if;

  if not public.is_workspace_owner(p_workspace_id) then
    raise exception 'FORBIDDEN';
  end if;

  update public.workspaces
  set name = v_name
  where id = p_workspace_id;

  if not found then
    raise exception 'NOT_FOUND';
  end if;
end;
$$;

create or replace function public.update_my_profile(p_display_name text, p_locale text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_display_name, ''));
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'INVALID_INPUT';
  end if;

  if p_locale not in ('en', 'id') then
    raise exception 'INVALID_INPUT';
  end if;

  update public.profiles
  set display_name = v_name,
      locale = p_locale
  where id = v_uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. Function privileges
-- -----------------------------------------------------------------------------
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.is_workspace_owner(uuid) from public, anon;
revoke all on function public.shares_workspace_with(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_owner(uuid) to authenticated;
grant execute on function public.shares_workspace_with(uuid) to authenticated;

revoke all on function public.create_workspace(text) from public, anon;
revoke all on function public.update_workspace(uuid, text) from public, anon;
revoke all on function public.update_my_profile(text, text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.update_workspace(uuid, text) to authenticated;
grant execute on function public.update_my_profile(text, text) to authenticated;
