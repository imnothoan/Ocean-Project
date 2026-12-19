-- Local Express database only: Supabase's auth.users already has banned_until.
alter table auth.users add column if not exists banned_until timestamptz;

-- Admin user management (Q-37 → Users): list, detail, lock / unlock.
-- No new table. Accounts are read from auth.users through these security definer functions;
-- a lock writes auth.users.banned_until, the column Supabase Auth's ban_duration sets.
-- Roles are app_metadata.role: 'admin', 'ctv' (volunteer organizer), anything else is a member.

-- Text matched literally inside ilike: \, % and _ lose their wildcard meaning.
create or replace function private.like_literal(value text)
returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(coalesce(value, ''), '\', '\\'), '%', '\%'), '_', '\_')
$$;
revoke all on function private.like_literal(text) from public, anon, authenticated;

create or replace function public.admin_list_users(
  q text default '', role_filter text default 'all', status_filter text default 'all',
  page_offset integer default 0, page_size integer default 20
)
returns table(id uuid, email text, display_name text, role text, created_at timestamptz, locked boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  pattern text := '%' || private.like_literal(btrim(coalesce(q, ''))) || '%';
  r text := coalesce(role_filter, 'all');
  s text := coalesce(status_filter, 'all');
  size integer := least(greatest(coalesce(page_size, 20), 1), 50);
begin
  if auth.uid() is null or ((select auth.jwt())->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  if r not in ('all', 'admin', 'ctv', 'member') or s not in ('all', 'active', 'locked') then
    raise exception 'Unknown filter.' using errcode = '23514';
  end if;
  if char_length(coalesce(q, '')) > 100 then
    raise exception 'Search must be at most 100 characters.' using errcode = '23514';
  end if;
  -- One row more than the page, so the app knows whether to offer "Load more".
  return query
    select u.id, u.email::text, p.display_name, u.raw_app_meta_data->>'role',
           u.created_at, coalesce(u.banned_until > now(), false)
      from auth.users u
      left join public.ocean_profiles p on p.id = u.id
     where (pattern = '%%' or u.email ilike pattern escape '\' or p.display_name ilike pattern escape '\')
       and case r
             when 'admin' then u.raw_app_meta_data->>'role' = 'admin'
             when 'ctv' then u.raw_app_meta_data->>'role' = 'ctv'
             when 'member' then coalesce(u.raw_app_meta_data->>'role', '') not in ('admin', 'ctv')
             else true
           end
       and case s
             when 'locked' then coalesce(u.banned_until > now(), false)
             when 'active' then not coalesce(u.banned_until > now(), false)
             else true
           end
     order by u.created_at desc, u.id
     offset greatest(coalesce(page_offset, 0), 0)
     limit size + 1;
end;
$$;
revoke all on function public.admin_list_users(text, text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, text, text, integer, integer) to authenticated;

create or replace function public.admin_user_detail(target uuid)
returns table(
  id uuid, email text, display_name text, role text, created_at timestamptz, locked boolean,
  last_sign_in_at timestamptz, reports_resolved integer, reports_rejected integer,
  application_status text, events_registered integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or ((select auth.jwt())->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.display_name, u.raw_app_meta_data->>'role', u.created_at,
           coalesce(u.banned_until > now(), false), u.last_sign_in_at,
           (select count(*)::integer from public.reports x where x.owner_id = u.id and x.status = 'resolved'),
           (select count(*)::integer from public.reports x where x.owner_id = u.id and x.status = 'rejected'),
           (select a.status from public.volunteer_applications a where a.user_id = u.id),
           (select count(*)::integer from public.event_registrations g
             where g.owner_id = u.id and g.status in ('pending', 'approved'))
      from auth.users u
      left join public.ocean_profiles p on p.id = u.id
     where u.id = target;
end;
$$;
revoke all on function public.admin_user_detail(uuid) from public, anon;
grant execute on function public.admin_user_detail(uuid) to authenticated;

-- Locks for 100 years (Supabase ban_duration has no "forever") or clears the lock.
-- A lock also ends the account's sessions, so the next token refresh fails.
-- Never the caller's own account or another administrator's.
create or replace function public.admin_set_user_lock(target uuid, locked boolean)
returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  target_role text;
begin
  if auth.uid() is null or ((select auth.jwt())->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot lock your own account.' using errcode = '42501';
  end if;
  select u.raw_app_meta_data->>'role' into target_role from auth.users u where u.id = target for update;
  -- No such account: null, which the API answers with 404.
  if not found then
    return null;
  end if;
  if target_role = 'admin' then
    raise exception 'Administrator accounts cannot be locked.' using errcode = '42501';
  end if;
  if coalesce(admin_set_user_lock.locked, false) then
    update auth.users u set banned_until = now() + interval '100 years' where u.id = target;
    -- Table and column names are fixed here; only the account id is a parameter.
    -- Supabase keeps refresh_tokens.user_id as text, the local database as uuid.
    if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'sessions') then
      execute 'delete from auth.sessions where user_id::text = $1' using target::text;
    end if;
    if exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'refresh_tokens') then
      execute 'delete from auth.refresh_tokens where user_id::text = $1' using target::text;
    end if;
  else
    update auth.users u set banned_until = null where u.id = target;
  end if;
  return coalesce(admin_set_user_lock.locked, false);
end;
$$;
revoke all on function public.admin_set_user_lock(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_lock(uuid, boolean) to authenticated;
