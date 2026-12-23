-- =============================================================================
-- Taskflow — Stage 7: enable Supabase Realtime (Postgres Changes) for tasks
-- RLS on public.tasks (SELECT policy) still decides which rows each subscriber receives:
-- owner = active + trashed tasks, member = active tasks only, removed members = nothing.
-- `replica identity full` lets DELETE events carry workspace_id so the workspace filter works.
-- Guarded so the migration is safe if the table is already published.
-- =============================================================================

alter table public.tasks replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'tasks'
     )
  then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
