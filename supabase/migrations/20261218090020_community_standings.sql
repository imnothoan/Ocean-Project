-- Keep the existing scoring, opt-in and tie rules. Fetch approval in the same
-- query so the podium and the list do not make a request for each member.
create function public.community_standings(period text default 'all')
returns table(member_id uuid, display_name text, points bigint, place bigint, verified_volunteer boolean)
language sql stable security invoker set search_path = '' as $$
  select r.member_id, r.display_name, r.points, r.place, p.verified_volunteer
    from public.ocean_leaderboard(period) r
    join public.ocean_profiles p on p.id = r.member_id
    order by r.place, r.display_name, r.member_id
$$;
revoke all on function public.community_standings(text) from public, anon;
grant execute on function public.community_standings(text) to authenticated;
