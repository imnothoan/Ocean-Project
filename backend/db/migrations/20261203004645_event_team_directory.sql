-- Event members share their public display name and activity role. Registration and contact details stay private.
create function private.event_team_directory(target uuid)
returns table(member_id uuid, display_name text, team_role text, is_organizer boolean)
language sql stable security definer set search_path = '' as $$
  with team as (
    select e.owner_id as member_id, 'Organizer'::text as team_role, true as is_organizer
      from public.events e where e.id = target and e.owner_id is not null
    union all
    select r.owner_id, coalesce(nullif(btrim(r.volunteer_role), ''), 'Volunteer'), false
      from public.event_registrations r join public.events e on e.id = r.event_id
      where r.event_id = target and r.status = 'approved' and r.owner_id is not null and r.owner_id is distinct from e.owner_id
  )
  select t.member_id, coalesce(nullif(btrim(p.display_name), ''), case when t.is_organizer then 'Organizer' else 'Participant' end), t.team_role, t.is_organizer
    from team t left join public.ocean_profiles p on p.id = t.member_id
    where (select private.is_event_member(target))
    order by t.is_organizer desc, 2, t.member_id;
$$;
revoke all on function private.event_team_directory(uuid) from public, anon;
grant execute on function private.event_team_directory(uuid) to authenticated;

create function public.event_team_directory(target uuid)
returns table(member_id uuid, display_name text, team_role text, is_organizer boolean)
language sql stable security invoker set search_path = '' as $$
  select * from private.event_team_directory(target);
$$;
revoke all on function public.event_team_directory(uuid) from public, anon;
grant execute on function public.event_team_directory(uuid) to authenticated;
