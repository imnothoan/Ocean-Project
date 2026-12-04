begin;
do $$
declare member uuid:=gen_random_uuid(); other_member uuid:=gen_random_uuid(); saved_id uuid; published uuid; unpublished uuid; actual text;
begin
  insert into auth.users(id,aud,role,created_at,updated_at) values(member,'authenticated','authenticated',now(),now());
  insert into public.fundraising_campaigns(name,category,goal_usd,description,organizer,published_at)
    values('Transactional coastline fundraiser','Cleanups',150,'SQL test','Class organizer',now()) returning id into published;
  insert into public.fundraising_campaigns(name,category,goal_usd,description,organizer)
    values('Transactional draft fundraiser','Cleanups',150,'SQL test','Class organizer') returning id into unpublished;
  insert into public.campaign_updates(campaign_id,title,body,kind,published_at)
    values(published,'Public update','Test','update',now()),(unpublished,'Private update','Test','impact',now());
  insert into auth.users(id,aud,role,created_at,updated_at) values(other_member,'authenticated','authenticated',now(),now());
  if not exists(select 1 from public.fundraising_campaigns where name='Coastal cleanup pledge board' and goal_usd is null and published_at <= now())
    then raise exception 'Class pledge board missing'; end if;
  perform set_config('request.jwt.claim.sub',member::text,true);
  set local role authenticated;
  insert into public.donations(donor_id,donor_name,amount,campaign_id,campaign,status)
    values(member,'Member',5,published,'Stale title','pending') returning campaign into actual;
  if actual<>'Transactional coastline fundraiser' then raise exception 'Missing canonical campaign'; end if;
  if exists(select 1 from public.campaign_updates where campaign_id=unpublished) then raise exception 'Draft update visible'; end if;
  begin
    insert into public.donations(donor_id,donor_name,amount,campaign,status) values(member,'Member',5,'Absent fundraiser','pending');
    raise exception 'Invalid campaign accepted';
  exception when check_violation then null; end;
  insert into public.donations(donor_id,donor_name,amount,campaign_id,campaign,note)
    values(member,'Anonymous',2.50,published,'Class campaign','Coastal fieldwork') returning id,status into saved_id,actual;
  if actual <> 'pledged' then raise exception 'New pledge classified as %', actual; end if;
  begin
    insert into public.donations(donor_id,donor_name,amount,campaign_id,campaign,status)
      values(member,'Member',5,published,'Class campaign','confirmed');
    raise exception 'Member marked a promise paid';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',other_member::text,true);
  if exists(select 1 from public.donations where id=saved_id) then raise exception 'Private pledge leaked'; end if;
end $$;
rollback;
