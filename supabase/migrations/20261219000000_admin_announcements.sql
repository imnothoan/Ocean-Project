-- Admin announcements: one notification row for every regular member (not admin, not ctv).
-- No new table or column: rows go into public.notifications with kind 'announcement'.

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('report','volunteer','recruit','thanks','guideline','system','announcement'));

-- Regular members who can still sign in. Supabase's auth.users has banned_until and
-- deleted_at; the local Express database does not, so each filter is added only when
-- its column exists. The column names are fixed here, never taken from input.
create or replace function private.announcement_audience()
returns setof uuid language plpgsql stable security definer set search_path = '' as $$
declare
  filter text := '';
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'auth' and table_name = 'users' and column_name = 'banned_until') then
    filter := filter || ' and (u.banned_until is null or u.banned_until <= now())';
  end if;
  if exists (select 1 from information_schema.columns
              where table_schema = 'auth' and table_name = 'users' and column_name = 'deleted_at') then
    filter := filter || ' and u.deleted_at is null';
  end if;
  return query execute
    'select u.id from auth.users u
      where coalesce(u.raw_app_meta_data->>''role'', '''') not in (''admin'', ''ctv'')' || filter;
end;
$$;
revoke all on function private.announcement_audience() from public, anon, authenticated;

-- Priority is left to the column default.
-- kind is 'announcement' (general) or 'recruit' (the volunteer recruiting notice).
create or replace function public.admin_send_announcement(
  title text, body text, pinned boolean default false, kind text default 'announcement'
)
returns table(recipients integer, sent_at timestamptz)
language plpgsql volatile security definer set search_path = '' as $$
declare
  t text := btrim(coalesce(title, ''));
  b text := btrim(coalesce(body, ''));
  k text := coalesce(kind, 'announcement');
  n integer;
begin
  if auth.uid() is null or ((select auth.jwt())->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  if char_length(t) not between 1 and 60 then
    raise exception 'Title must be 1 to 60 characters.' using errcode = '23514';
  end if;
  if char_length(b) not between 1 and 200 then
    raise exception 'Message must be 1 to 200 characters.' using errcode = '23514';
  end if;
  if k not in ('announcement', 'recruit') then
    raise exception 'Kind must be announcement or recruit.' using errcode = '23514';
  end if;
  -- One send at a time, so a double tap cannot slip past the duplicate check.
  perform pg_advisory_xact_lock(hashtext('public.admin_send_announcement'));
  if exists (select 1 from public.notifications x
              where x.kind = k and x.title = t and x.body = b
                and x.created_at > now() - interval '60 seconds') then
    raise exception 'Announcement already sent.' using errcode = '23505';
  end if;
  insert into public.notifications (user_id, title, body, kind, pinned)
    select a.id, t, b, k, coalesce(pinned, false)
      from private.announcement_audience() as a(id);
  get diagnostics n = row_count;
  return query select n, now();
end;
$$;
revoke all on function public.admin_send_announcement(text, text, boolean, text) from public, anon;
grant execute on function public.admin_send_announcement(text, text, boolean, text) to authenticated;
