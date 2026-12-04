begin;
do $$
declare
  member uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  meeting uuid := gen_random_uuid();
begin
  insert into auth.users(id,aud,role) values (member,'authenticated','authenticated'), (other,'authenticated','authenticated');
  insert into public.events(id,title,description,location,event_date,capacity)
    values (meeting,'Packing exercise','Rollback fixture','Coast',now()+interval '1 day',5);
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',member)::text,true);
  set local role authenticated;
  insert into public.event_packing_items(event_id,item_name) values (meeting,'Reusable gloves') on conflict do nothing;
  insert into public.event_packing_items(event_id,item_name) values (meeting,'Reusable gloves') on conflict do nothing;
  if (select count(*) from public.event_packing_items where event_id=meeting) <> 1 then raise exception 'Packing is not idempotent'; end if;
  perform set_config('request.jwt.claim.sub',other::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',other)::text,true);
  if exists(select from public.event_packing_items where event_id=meeting) then raise exception 'Shared another member checklist'; end if;
  delete from public.event_packing_items where event_id=meeting;
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',member)::text,true);
  if not exists(select from public.event_packing_items where event_id=meeting) then raise exception 'Another member removed an item'; end if;
  delete from public.event_packing_items where event_id=meeting and item_name='Reusable gloves';
  if exists(select from public.event_packing_items where event_id=meeting) then raise exception 'Unpack failed'; end if;
end $$;
rollback;
