-- Check-in is only accepted from one hour before the event starts until it ends.
-- The end is ended_at when the organizer closed the event, otherwise start + duration (6 hours when no duration is set).
create or replace function private.attend_event(target uuid, supplied_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  result uuid;
  ev public.events%rowtype;
begin
  select * into ev from public.events where id = target;
  if not found then
    raise exception 'Event not found.' using errcode = 'P0002';
  end if;
  if not exists(select 1 from public.event_registrations where event_id=target and owner_id=(select auth.uid()) and status='approved') then
    raise exception 'An approved registration is required.' using errcode='42501';
  end if;
  -- Someone who already checked in keeps their record.
  select id into result from public.event_checkins where event_id=target and user_id=(select auth.uid());
  if found then
    return result;
  end if;
  if ev.ended_at is not null
     or now() > ev.event_date + make_interval(mins => coalesce(ev.duration_minutes, 360)) then
    raise exception 'Check-in has closed for this event.';
  end if;
  if now() < ev.event_date - interval '1 hour' then
    raise exception 'Check-in opens one hour before the event starts.';
  end if;
  if not exists(select 1 from private.event_attendance_codes where event_id=target and code::text=lower(trim(supplied_code))) then
    raise exception 'Incorrect event check-in code.';
  end if;
  insert into public.event_checkins(event_id,user_id,code) values(target,(select auth.uid()),'verified')
    on conflict(event_id,user_id) do nothing;
  select id into strict result from public.event_checkins where event_id=target and user_id=(select auth.uid());
  return result;
end $$;
