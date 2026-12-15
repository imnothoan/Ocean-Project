begin;
do $$
declare
  organizer uuid := gen_random_uuid();
  guest uuid := gen_random_uuid();
  today uuid;
  future uuid;
  activity uuid;
  affected integer;
begin
  insert into auth.users (id) values (organizer), (guest);
  insert into public.fundraising_campaigns(name, category, organizer, description, published_at)
  values ('Published ' || organizer, 'Cleanups', 'Field team', 'Fieldwork', now()) returning id into today;
  insert into public.fundraising_campaigns(name, category, organizer, description, published_at)
  values ('Future ' || organizer, 'Cleanups', 'Field team', 'Fieldwork', now()+interval '1 month') returning id into future;
  perform set_config('request.jwt.claim.sub', organizer::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',organizer,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  set local role authenticated;
  insert into public.events(owner_id, title, location, event_date, pledge_campaign_id)
  values(organizer,'Fieldwork','Meeting point',now()+interval '1 day',today) returning id into activity;
  begin
    update public.events set pledge_campaign_id=future where id=activity;
    raise exception 'An unpublished campaign was accepted';
  exception when check_violation then null;
  end;
  perform set_config('request.jwt.claim.sub', guest::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',guest,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  update public.events set pledge_campaign_id=null where id=activity;
  get diagnostics affected=row_count;
  if affected<>0 then raise exception 'Someone else changed the organizer campaign'; end if;
  perform set_config('request.jwt.claim.sub', organizer::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',organizer,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  update public.events set pledge_campaign_id=null where id=activity;
  if not exists(select 1 from public.events where id=activity and pledge_campaign_id is null) then
    raise exception 'Removing an optional campaign did not persist';
  end if;
  reset role;
end $$;
rollback;
