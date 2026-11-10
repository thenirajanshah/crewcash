-- ==============================================================================
-- CREWCASH SUPABASE SCHEMA & ROW-LEVEL SECURITY (RLS)
-- ==============================================================================

-- 1. Profiles Table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text,
  upi_id text,
  avatar_color text default 'bg-indigo-500',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Groups Table
create table if not exists public.groups (
  id text primary key,
  name text not null,
  description text,
  currency text default 'INR',
  invite_code text unique not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Group Members Table
create table if not exists public.group_members (
  id text primary key,
  group_id text not null references public.groups(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text,
  upi_id text,
  avatar_color text default 'bg-indigo-500',
  role text default 'member',
  created_at timestamptz default now()
);

-- 4. Expenses Table
create table if not exists public.expenses (
  id text primary key,
  group_id text not null references public.groups(id) on delete cascade,
  title text not null,
  amount_in_subunits bigint not null,
  currency text default 'INR',
  date text not null,
  category text default 'general',
  split_type text default 'EQUAL',
  payers jsonb not null default '[]'::jsonb,
  participants jsonb not null default '[]'::jsonb,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 5. Settlements Table
create table if not exists public.settlements (
  id text primary key,
  group_id text not null references public.groups(id) on delete cascade,
  from_member_id text not null,
  to_member_id text not null,
  amount_in_subunits bigint not null,
  currency text default 'INR',
  date text not null,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now()
);

-- 6. Activities Table
create table if not exists public.activities (
  id text primary key,
  group_id text not null references public.groups(id) on delete cascade,
  type text not null,
  title text not null,
  description text not null,
  created_at timestamptz default now()
);

-- Create indexes for performance
create index ify_group_members_group_id on public.group_members(group_id);
create index ify_group_members_user_id on public.group_members(user_id);
create index ify_expenses_group_id on public.expenses(group_id);
create index ify_settlements_group_id on public.settlements(group_id);
create index ify_activities_group_id on public.activities(group_id);
create index ify_groups_invite_code on public.groups(invite_code);

-- ==============================================================================
-- SECURITY DEFINER HELPER FUNCTIONS (Prevents Infinite RLS Recursion)
-- ==============================================================================

create or replace function public.is_group_member(check_group_id text, check_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = check_group_id
      and user_id = check_user_id
  );
$$;

create or replace function public.is_group_creator(check_group_id text, check_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.groups
    where id = check_group_id
      and created_by = check_user_id
  );
$$;

-- Function to Get Public Group Preview via Invite Code (accessible to anon & authenticated)
create or replace function public.get_group_by_invite_code(code text)
returns table (
  id text,
  name text,
  description text,
  member_count bigint
)
language sql
security definer
set search_path = public
stable
as $$
  select
    g.id,
    g.name,
    g.description,
    count(m.id)::bigint as member_count
  from public.groups g
  left join public.group_members m on m.group_id = g.id
  where g.invite_code = trim(code) or g.id = trim(code)
  group by g.id, g.name, g.description
  limit 1;
$$;

revoke execute on function public.get_group_by_invite_code(text) from public;
grant execute on function public.get_group_by_invite_code(text) to anon, authenticated;

-- Function to Join Group via Invite Code (accessible to authenticated only)
create or replace function public.join_group_by_invite_code(
  code text,
  member_name text default null,
  upi text default null
)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare
  target_group public.groups;
  current_user_id uuid := auth.uid();
  existing_member_id text;
  display_name text;
begin
  if current_user_id is null then
    raise exception 'Authentication required to join group';
  end if;

  select * into target_group
  from public.groups
  where invite_code = trim(code) or id = trim(code)
  limit 1;

  if target_group.id is null then
    raise exception 'Invalid invite code or group not found';
  end if;

  -- Determine display name
  if member_name is not null and trim(member_name) <> '' then
    display_name := trim(member_name);
  else
    select coalesce(name, split_part(email, '@', 1)) into display_name
    from public.profiles
    where id = current_user_id;

    if display_name is null or trim(display_name) = '' then
      display_name := coalesce(
        auth.jwt()->'user_metadata'->>'full_name',
        auth.jwt()->'user_metadata'->>'name',
        split_part(auth.jwt()->>'email', '@', 1),
        'Friend'
      );
    end if;
  end if;

  -- Check if already member
  select id into existing_member_id
  from public.group_members
  where group_id = target_group.id and user_id = current_user_id
  limit 1;

  if existing_member_id is null then
    insert into public.group_members (id, group_id, user_id, name, upi_id)
    values (
      'mem_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      target_group.id,
      current_user_id,
      display_name,
      nullif(trim(upi), '')
    );

    insert into public.activities (id, group_id, type, title, description)
    values (
      'act_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      target_group.id,
      'MEMBER_ADDED',
      'Member Joined',
      display_name || ' joined the group via invite link'
    );
  end if;

  return target_group;
end;
$$;

revoke execute on function public.join_group_by_invite_code(text, text, text) from public, anon;
grant execute on function public.join_group_by_invite_code(text, text, text) to authenticated;

-- Backward compatibility alias
create or replace function public.join_group_via_invite(
  invite_code_param text,
  member_name_param text default null,
  upi_id_param text default null
)
returns public.groups
language sql
security definer
set search_path = public
as $$
  select public.join_group_by_invite_code(invite_code_param, member_name_param, upi_id_param);
$$;

-- Trigger to auto-create profile on signup and populate full_name from Google OAuth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_name text;
begin
  user_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, name, email)
  values (
    new.id,
    user_name,
    new.email
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = case
      when public.profiles.name is null or public.profiles.name = '' or public.profiles.name = split_part(new.email, '@', 1)
        then coalesce(user_name, public.profiles.name)
      else public.profiles.name
    end,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.settlements enable row level security;
alter table public.activities enable row level security;

-- PROFILES
create policy "Users can view any profile"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid());

-- GROUPS
create policy "Users can view groups they belong to or by invite code"
  on public.groups for select
  to authenticated
  using (
    created_by = auth.uid()
    or public.is_group_member(id, auth.uid())
    or invite_code is not null
  );

create policy "Users can create groups"
  on public.groups for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "Members or creators can update groups"
  on public.groups for update
  to authenticated
  using (created_by = auth.uid() or public.is_group_member(id, auth.uid()));

create policy "Creators can delete groups"
  on public.groups for delete
  to authenticated
  using (created_by = auth.uid());

-- GROUP MEMBERS
create policy "Members can view other members in their groups"
  on public.group_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_group_creator(group_id, auth.uid())
    or public.is_group_member(group_id, auth.uid())
  );

create policy "Group members or creator can add members"
  on public.group_members for insert
  to authenticated
  with check (
    public.is_group_creator(group_id, auth.uid())
    or public.is_group_member(group_id, auth.uid())
    or user_id = auth.uid()
  );

create policy "Members can update their own entry or creator can update"
  on public.group_members for update
  to authenticated
  using (user_id = auth.uid() or public.is_group_creator(group_id, auth.uid()));

create policy "Creator or member themselves can remove member"
  on public.group_members for delete
  to authenticated
  using (user_id = auth.uid() or public.is_group_creator(group_id, auth.uid()));

-- EXPENSES
create policy "Group members can view expenses"
  on public.expenses for select
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can insert expenses"
  on public.expenses for insert
  to authenticated
  with check (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can update expenses"
  on public.expenses for update
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can delete expenses"
  on public.expenses for delete
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

-- SETTLEMENTS
create policy "Group members can view settlements"
  on public.settlements for select
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can insert settlements"
  on public.settlements for insert
  to authenticated
  with check (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can delete settlements"
  on public.settlements for delete
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

-- ACTIVITIES
create policy "Group members can view activities"
  on public.activities for select
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

create policy "Group members can insert activities"
  on public.activities for insert
  to authenticated
  with check (public.is_group_member(group_id, auth.uid()) or public.is_group_creator(group_id, auth.uid()));

-- ==============================================================================
-- 10. REALTIME PUBLICATIONS
-- ==============================================================================
alter table public.groups replica identity full;
alter table public.group_members replica identity full;
alter table public.expenses replica identity full;
alter table public.settlements replica identity full;
alter table public.activities replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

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
