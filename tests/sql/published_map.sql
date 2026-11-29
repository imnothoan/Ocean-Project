begin;
do $$
declare reporter uuid:=gen_random_uuid(); marker uuid:=gen_random_uuid(); pin public.published_map_reports;
begin
  insert into auth.users(id,aud,role,created_at,updated_at) values(reporter,'authenticated','authenticated',now(),now());
  insert into public.reports(id,owner_id,category,title,location,status,details,share_map_pin)
    values(marker,reporter,'animal','Observation','16.05789, 108.24678','submitted','{"severity":"High","waste":"Plastic|private note"}',true);
  if exists(select from public.published_map_reports where id=marker) then raise exception 'Unreviewed pin published'; end if;
  update public.reports set status='reviewing' where id=marker;
  set local role anon;
  select * into strict pin from public.published_map_reports where id=marker;
  if pin.latitude<>16.1 or pin.longitude<>108.2 or pin.waste<>array['Plastic'] then raise exception 'Incorrect public pin projection'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub',reporter::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',reporter)::text,true);
  set local role authenticated;
  perform public.set_my_map_pin(marker,false);
  if exists(select from public.published_map_reports where id=marker) then raise exception 'Withdrawal failed'; end if;
end;
$$;
rollback;
