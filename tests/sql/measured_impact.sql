begin;
do $$
declare
  organizer uuid := gen_random_uuid();
  meeting uuid;
  example uuid;
  target_day date := date '1924-07-04';
  mass numeric;
  classified numeric;
begin
  insert into auth.users(id) values(organizer);
  insert into public.events(owner_id,title,location,event_date)
    values(organizer,'Field measurement','Survey site',target_day + time '12:00' at time zone 'UTC') returning id into meeting;
  insert into public.events(title,location,event_date,is_example)
    values('Private installer example','Historical location',now(),true) returning id into example;
  insert into public.event_recaps(event_id,author_id,body,total_kg,created_at)
    values(meeting,organizer,'First reading',12,now()-interval '1 day'),(meeting,organizer,'Corrected reading',15,now());
  insert into public.impact_metrics(metric_date,total_kg,is_example) values(target_day-1,900,true);
  insert into public.event_recaps(event_id,author_id,body,participant_count,restored_area_m2)
    values(meeting,organizer,'Recorded survey area',0,12.5);
  begin
    insert into public.event_recaps(event_id,author_id,body,participant_count)
      values(meeting,organizer,'Invalid count',-1);
    raise exception 'Negative attendance was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.event_recaps(event_id,author_id,body,restored_area_m2)
      values(meeting,organizer,'Invalid area','NaN');
    raise exception 'An undefined area was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.event_recaps(event_id,author_id,body,recyclable_kg)
      values(meeting,organizer,'Recycled with no total',3);
    raise exception 'Recyclable weight without a total was accepted';
  exception when check_violation then null; end;
  set local role anon;
  if not exists(select 1 from public.event_recaps where event_id=meeting and participant_count=0 and restored_area_m2=12.5)
    or not exists(select 1 from public.event_recaps where event_id=meeting and participant_count is null and restored_area_m2 is null) then
    raise exception 'Public measurements lost the distinction between zero and an unrecorded reading';
  end if;
  if exists(select id from public.events where id=example)
    or exists(select metric_date from public.impact_metrics where metric_date=target_day-1) then
    raise exception 'An installation example was exposed';
  end if;
  select total_kg, plastic_kg+organic_kg+other_kg into mass,classified
    from public.measured_waste_by_day where metric_date=target_day;
  if mass is distinct from 15 or classified is distinct from 0 then
    raise exception 'Duplicate recaps or unsupported material categories in published mass';
  end if;
  reset role;
  insert into public.impact_metrics(metric_date,total_kg,plastic_kg) values(target_day,20,4);
  set local role authenticated;
  select total_kg,plastic_kg into mass,classified from public.measured_waste_by_day where metric_date=target_day;
  if mass is distinct from 20 or classified is distinct from 4 then
    raise exception 'Daily measurement and event recap were counted twice';
  end if;
end $$;
rollback;
