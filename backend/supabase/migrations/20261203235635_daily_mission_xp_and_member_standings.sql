-- A daily award is kept after it is earned, including when a member removes a like.
create table private.daily_mission_xp (
  member_id uuid not null references auth.users(id) on delete cascade,
  mission text not null check (mission in ('sorting', 'support')),
  earned_at timestamptz not null,
  mission_day date generated always as ((earned_at at time zone 'Asia/Ho_Chi_Minh')::date) stored,
  primary key (member_id, mission, mission_day)
);
alter table private.daily_mission_xp enable row level security;
revoke all on private.daily_mission_xp from public, anon, authenticated;
grant select on private.daily_mission_xp to authenticated;
create policy "Read own daily mission awards" on private.daily_mission_xp
  for select to authenticated using (member_id = (select auth.uid()));

create view private.post_support_activity with (security_invoker = true) as
  select user_id as member_id, post_id, liked_at as happened_at from private.member_like_times
  union all select author_id, post_id, created_at from public.post_comments
  union all select user_id, post_id, liked_at from private.field_note_like_times
  union all select author_id, post_id, created_at from public.field_note_comments where author_id is not null;
revoke all on private.post_support_activity from public, anon, authenticated;

-- Preserve dated completions from before the daily awards were introduced.
insert into private.daily_mission_xp(member_id, mission, earned_at)
select user_id, 'sorting', completed_at from public.learning_progress where activity = 'pet-bottle';
with posts as (
  select member_id, post_id, (happened_at at time zone 'Asia/Ho_Chi_Minh')::date as day,
         min(happened_at) as first_support
    from private.post_support_activity group by 1, 2, 3
), ordered as (
  select member_id, first_support,
         row_number() over (partition by member_id, day order by first_support, post_id) as position
    from posts
)
insert into private.daily_mission_xp(member_id, mission, earned_at)
select member_id, 'support', first_support from ordered where position = 3;

create or replace function private.complete_sorting(answer text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or answer is distinct from 'recycling' then
    raise exception 'Complete the sorting question first.';
  end if;
  insert into public.learning_progress(user_id, activity) values (auth.uid(), 'pet-bottle') on conflict do nothing;
  insert into private.daily_mission_xp(member_id, mission, earned_at) values (auth.uid(), 'sorting', now()) on conflict do nothing;
end $$;

create function private.credit_post_support() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  member uuid;
  happened timestamptz;
  local_day date;
begin
  if tg_table_name in ('post_comments', 'field_note_comments') then
    member := new.author_id;
    happened := new.created_at;
  else
    member := new.user_id;
    happened := new.liked_at;
  end if;
  if member is null then return new; end if;
  local_day := (happened at time zone 'Asia/Ho_Chi_Minh')::date;
  perform pg_advisory_xact_lock(hashtextextended(member::text, 41));
  if not exists (select from private.daily_mission_xp
                   where member_id = member and mission = 'support' and mission_day = local_day)
     and exists (select 1 from private.post_support_activity where member_id = member
                   and happened_at >= (local_day::timestamp at time zone 'Asia/Ho_Chi_Minh')
                   and happened_at < ((local_day + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh')
                   group by post_id offset 2) then
    insert into private.daily_mission_xp(member_id, mission, earned_at) values (member, 'support', happened) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function private.credit_post_support() from public, anon, authenticated;
create trigger credit_support_on_member_like after insert on private.member_like_times for each row execute function private.credit_post_support();
create trigger credit_support_on_group_like after insert on private.field_note_like_times for each row execute function private.credit_post_support();
create trigger credit_support_on_member_comment after insert on public.post_comments for each row execute function private.credit_post_support();
create trigger credit_support_on_group_comment after insert on public.field_note_comments for each row execute function private.credit_post_support();

-- All screens and both ranking APIs read the same awards. Spending a reward only changes the balance.
create view private.member_earnings with (security_invoker = true) as
  select member_id, mission as kind, mission_day::text as source, earned_at, 10 as xp from private.daily_mission_xp
  union all select user_id, 'learning', activity, completed_at, 10 from public.learning_progress where activity <> 'pet-bottle'
  union all select user_id, 'checkin', event_id::text, created_at, 50 from public.event_checkins
  union all select r.owner_id, 'report', r.id::text,
      coalesce((select min(h.created_at) from public.report_status_history h where h.report_id = r.id and h.status = 'resolved'), r.created_at), 30
    from public.reports r where r.status = 'resolved';
revoke all on private.member_earnings from public, anon, authenticated;
grant select on private.member_earnings to authenticated;

create function public.my_xp_activity() returns table(id text, kind text, source text, earned_at timestamptz, xp integer)
language sql stable security invoker set search_path = '' as $$
  select e.kind || ':' || e.source, e.kind, e.source, e.earned_at, e.xp from private.member_earnings e
    where e.member_id = (select auth.uid()) order by e.earned_at desc, e.kind, e.source
$$;
create or replace function public.ocean_points() returns integer language sql stable security invoker set search_path = '' as $$
  select (coalesce((select sum(xp) from private.member_earnings where member_id = (select auth.uid())), 0)
        - coalesce((select sum(cost) from public.reward_claims where user_id = (select auth.uid())), 0))::integer
$$;

create function private.member_standings(period text) returns table(member_id uuid, display_name text, points bigint, place bigint)
language sql stable security definer set search_path = '' as $$
  with cutoff as (
    select case period when 'week' then date_trunc('week', now(), 'Asia/Ho_Chi_Minh')
                       when 'month' then date_trunc('month', now(), 'Asia/Ho_Chi_Minh')
                       else '-infinity'::timestamptz end as since
  ), scores as (
    select p.id, p.display_name, sum(e.xp) as points from public.ocean_profiles p
      join private.member_earnings e on e.member_id = p.id cross join cutoff
      where p.public_ranking and e.earned_at >= cutoff.since and (select auth.uid()) is not null
      group by p.id, p.display_name
  ), ranked as (
    select scores.*, rank() over (order by scores.points desc) as place,
           row_number() over (order by scores.points desc, scores.display_name, scores.id) as row_number from scores
  )
  select r.id, r.display_name, r.points, r.place from ranked r where r.row_number <= 100 or r.id = (select auth.uid())
    order by r.row_number
$$;
create function public.ocean_leaderboard(period text default 'all') returns table(member_id uuid, display_name text, points bigint, place bigint)
language sql stable security invoker set search_path = '' as $$ select * from private.member_standings(period) $$;
create or replace function private.ocean_ranking(period text) returns table(member_id uuid, display_name text, points bigint)
language sql stable security invoker set search_path = '' as $$
  select s.member_id, s.display_name, s.points from private.member_standings(period) s limit 100
$$;
revoke all on function public.my_xp_activity(), private.member_standings(text), public.ocean_leaderboard(text) from public, anon;
grant execute on function public.my_xp_activity(), private.member_standings(text), public.ocean_leaderboard(text) to authenticated;
