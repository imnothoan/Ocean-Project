-- How many volunteers have checked in, for the events the caller organizes.
-- event_checkins is only readable by the attendee, so organizers need this definer function.
create function public.event_checkin_counts()
returns table(event_id uuid, checked_in integer)
language sql stable security definer set search_path = '' as $$
  select c.event_id, count(*)::integer
    from public.event_checkins c
    join public.events e on e.id = c.event_id
    where e.owner_id = (select auth.uid())
    group by c.event_id;
$$;
revoke all on function public.event_checkin_counts() from public, anon;
grant execute on function public.event_checkin_counts() to authenticated;
