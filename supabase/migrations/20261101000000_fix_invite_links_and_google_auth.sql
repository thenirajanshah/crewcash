-- ==============================================================================
-- CREWCASH SUPABASE MIGRATION: FIX INVITE LINKS & GOOGLE AUTH PROFILE METADATA
-- ==============================================================================

-- 1. SECURITY DEFINER function to get public group preview by invite code
-- Granted to anon and authenticated. Returns only id, name, description, member_count.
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

-- 2. SECURITY DEFINER function to join group by invite code
-- Adds auth.uid() to group_members. Granted to authenticated only.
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

-- 3. Ensure handle_new_user trigger fills the profile name from Google's full_name metadata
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
