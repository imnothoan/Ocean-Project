begin;
do $$
declare
  host uuid := gen_random_uuid(); member_a uuid := gen_random_uuid(); member_b uuid := gen_random_uuid();
  waiting uuid := gen_random_uuid(); outsider uuid := gen_random_uuid(); activity uuid := gen_random_uuid();
  viewer uuid; visible_team integer;
begin
  insert into auth.users(id,aud,role,created_at,updated_at)
    select id,'authenticated','authenticated',now(),now() from unnest(array[host,member_a,member_b,waiting,outsider]) id;
  insert into public.events(id,owner_id,title,location,event_date) values(activity,host,'Shore survey','Coast',now()+interval '1 day');
  insert into public.ocean_profiles(id,display_name) values(member_a,'Shared display name');
  insert into public.event_registrations(event_id,owner_id,participant_name,participant_email,status,volunteer_role)
    values(activity,member_a,'Private registration A','a@example.invalid','approved','Survey'),
          (activity,member_b,'Private registration B','b@example.invalid','approved','Sorting'),
          (activity,waiting,'Private registration C','c@example.invalid','pending','Sorting');
  if has_function_privilege('anon','public.event_team_directory(uuid)','EXECUTE') then raise exception 'Anonymous team access'; end if;
  foreach viewer in array array[host,member_a,waiting,outsider] loop
    perform set_config('request.jwt.claim.sub',viewer::text,true);
    perform set_config('request.jwt.claims',json_build_object('sub',viewer,'role','authenticated')::text,true);
    set local role authenticated;
    select count(*) into visible_team from public.event_team_directory(activity);
    if viewer in (host,member_a) then
      if visible_team <> 3 or not exists(select 1 from public.event_team_directory(activity) where display_name='Shared display name' and team_role='Survey')
        or not exists(select 1 from public.event_team_directory(activity) where member_id=member_b and display_name='Participant')
        or exists(select 1 from public.event_team_directory(activity) where display_name like 'Private%' or member_id=waiting)
        then raise exception 'Incorrect team directory'; end if;
      if viewer=member_a and exists(select 1 from public.event_registrations where owner_id=member_b and event_id=activity) then raise exception 'Registration details are visible'; end if;
    elsif visible_team <> 0 then raise exception 'Non-member can see the team';
    end if;
    reset role;
  end loop;
end $$;
rollback;
