-- The app sends the note ID. The database fills in the signed-in member.
begin;
do $$
declare
  member_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  note_id uuid;
  removed integer;
begin
  select id into strict note_id from public.community_field_notes order by created_at limit 1;
  insert into auth.users(id, aud, role, created_at, updated_at) values
    (member_id, 'authenticated', 'authenticated', now(), now()),
    (other_id, 'authenticated', 'authenticated', now(), now());
  perform set_config('request.jwt.claim.sub', member_id::text, true);
  set local role authenticated;
  insert into public.field_note_likes(post_id) values (note_id);
  if not exists (select 1 from public.field_note_likes where post_id=note_id and user_id=member_id) then
    raise exception 'The reaction was not saved for its member';
  end if;
  perform set_config('request.jwt.claim.sub', other_id::text, true);
  delete from public.field_note_likes where post_id=note_id and user_id=member_id;
  get diagnostics removed = row_count;
  if removed <> 0 then raise exception 'A second member removed the first reaction'; end if;
  perform set_config('request.jwt.claim.sub', member_id::text, true);
  delete from public.field_note_likes where post_id=note_id and user_id=member_id;
  get diagnostics removed = row_count;
  if removed <> 1 then raise exception 'The member could not undo their reaction'; end if;
  reset role;
end $$;
select 'Field note heart saved and removed by its owner' as verification;
rollback;
