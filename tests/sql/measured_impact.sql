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
  set local role anon;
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
