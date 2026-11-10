-- ==============================================================================
-- CREWCASH SUPABASE MIGRATION: ENABLE REALTIME SUBSCRIPTIONS
-- ==============================================================================
-- This migration enables PostgreSQL Realtime for Crewcash tables so expenses,
-- settlements, members, and group updates sync live across devices.

-- 1. Enable REPLICA IDENTITY FULL so UPDATE and DELETE events include full row data
alter table public.groups replica identity full;
alter table public.group_members replica identity full;
alter table public.expenses replica identity full;
alter table public.settlements replica identity full;
alter table public.activities replica identity full;

-- 2. Add tables to the supabase_realtime publication
do $$
begin
  -- Ensure publication exists
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  -- Add tables safely
  begin
    alter publication supabase_realtime add table public.groups;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.group_members;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.expenses;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.settlements;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.activities;
  exception when duplicate_object then null;
  end;
end $$;
