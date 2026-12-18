-- The directory is public. Expose only the approval result, never application details.
alter table public.ocean_profiles
  add column verified_volunteer boolean not null default false,
  add column demo_avatar_path text,
  add constraint demo_portrait_in_own_folder check (
    demo_avatar_path is null or demo_avatar_path = id::text || '/demo/avatar.jpg'
  );

-- RLS restricts rows, not columns. Keep id writable for PostgREST merge upserts.
revoke insert, update on public.ocean_profiles from public, anon, authenticated;
grant insert (id, display_name, handle, location, bio, interests, public_ranking),
      update (id, display_name, handle, location, bio, interests, public_ranking)
  on public.ocean_profiles to authenticated;

-- An applicant can have no public profile yet. Never copy their private name,
-- email, phone or location into the directory.
create function private.sync_volunteer_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and old.status = 'approved' then
    if tg_op = 'DELETE' or new.user_id is distinct from old.user_id or new.status <> 'approved' then
      update public.ocean_profiles set verified_volunteer = false where id = old.user_id;
    end if;
  end if;
  if tg_op <> 'DELETE' and new.status = 'approved' then
    insert into public.ocean_profiles (id, display_name, verified_volunteer)
      values (new.user_id, 'BlueCitizen', true)
      on conflict (id) do update set verified_volunteer = true;
  end if;
  return null;
end;
$$;
revoke all on function private.sync_volunteer_badge() from public, anon, authenticated;
create trigger sync_volunteer_badge
  after insert or update of status, user_id or delete on public.volunteer_applications
  for each row execute function private.sync_volunteer_badge();

insert into public.ocean_profiles (id, display_name, verified_volunteer)
  select user_id, 'BlueCitizen', true from public.volunteer_applications where status = 'approved'
  on conflict (id) do update set verified_volunteer = true;
