begin;
do $$
declare
  member uuid := gen_random_uuid();
  peer uuid := gen_random_uuid();
  note uuid;
  other uuid;
  third uuid;
  mine bigint;
  theirs bigint;
begin
  insert into auth.users(id,aud,role,created_at,updated_at)
    select id,'authenticated','authenticated',now(),now() from unnest(array[member,peer]) as id;
  insert into public.ocean_profiles(id,display_name,public_ranking)
    values (member,'Mission participant',false),(peer,'Peer',true);
  insert into private.daily_mission_xp(member_id,mission,earned_at)
    select member,'sorting',now()-make_interval(days=>n) from generate_series(1,8) n;
  insert into private.daily_mission_xp(member_id,mission,earned_at)
    select peer,'sorting',now()-make_interval(days=>n) from generate_series(1,10) n;
  insert into public.community_posts(author_id,body) values(peer,'Dated coastal observation') returning id into other;
  select id into strict note from public.community_field_notes order by id limit 1;
  select id into strict third from public.community_field_notes where id<>note order by id limit 1;
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',member,'role','authenticated')::text,true);
  set local role authenticated;
  perform public.complete_sorting_quiz('recycling'); perform public.complete_sorting_quiz('recycling');
  if public.ocean_points() <> 90 then raise exception 'The first correct answer today must add 10 XP just once'; end if;
  insert into public.field_note_likes(post_id) values(note);
  insert into public.field_note_comments(post_id,body) values(note,'Thank you for documenting this.');
  insert into public.post_likes(post_id) values(other);
  if public.ocean_points() <> 90 then raise exception 'Two different posts are insufficient'; end if;
  insert into public.field_note_likes(post_id) values(third);
  delete from public.field_note_likes where post_id=note and user_id=member;
  insert into public.field_note_likes(post_id) values(note);
  if public.ocean_points() <> 100 or (select sum(xp) from public.my_xp_activity()) <> 100 then
    raise exception 'Expected 100 XP including one permanent support award';
  end if;
  if exists(select from public.ocean_leaderboard() where member_id=member) then raise exception 'Opt-out ignored'; end if;
  update public.ocean_profiles set public_ranking=true where id=member;
  select place into strict mine from public.ocean_leaderboard() where member_id=member and points=100;
  select place into strict theirs from public.ocean_leaderboard() where member_id=peer and points=100;
  if mine<>theirs then raise exception 'Equal XP should share rank'; end if;
  if (select points from public.ocean_leaderboard('week') where member_id=member) is distinct from
     (select sum(xp) from public.my_xp_activity() where earned_at>=date_trunc('week',now(),'Asia/Ho_Chi_Minh')) then
    raise exception 'Weekly score differs from earning history';
  end if;
  reset role;
  insert into private.daily_mission_xp(member_id,mission,earned_at)
    select member,'sorting',now()-make_interval(days=>n) from generate_series(11,30) n;
  set local role authenticated;
  perform public.redeem_class_reward();
  if public.ocean_points()<>0 or (select sum(xp) from public.my_xp_activity())<>300 or
     (select points from public.ocean_leaderboard() where member_id=member)<>300 then
    raise exception 'Spending must only affect the redeemable balance';
  end if;
  reset role;
end $$;
select 'Daily credit, distinct posts, 90 to 100 XP, retries, opt-in, tied ranks and spending passed' as verification;
rollback;
