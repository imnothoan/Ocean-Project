-- Admin dashboard (Q-36): recent volunteer sign-ups per event. Counts and times only, no people.
create or replace function public.admin_registration_activity(since timestamptz default now() - interval '30 days')
returns table(event_id uuid, event_title text, registrations integer, last_registered_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or ((select auth.jwt())->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  return query
    select e.id, e.title, count(*)::integer, max(r.created_at)
      from public.event_registrations r
      join public.events e on e.id = r.event_id
     where r.status <> 'rejected'
     group by e.id, e.title
    having max(r.created_at) >= since
     order by max(r.created_at) desc
     limit 20;
end;
$$;
revoke all on function public.admin_registration_activity(timestamptz) from public, anon;
grant execute on function public.admin_registration_activity(timestamptz) to authenticated;
