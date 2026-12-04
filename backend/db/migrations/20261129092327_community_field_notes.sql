-- Groups can publish sourced material without creating a person or claiming a member's identity.
alter table public.community_groups add column image_key text;

create table public.community_field_notes (
  id uuid primary key default gen_random_uuid(),
  group_id text not null references public.community_groups(id),
  title text not null check (length(trim(title)) between 1 and 150),
  body text not null check (length(trim(body)) between 3 and 2000),
  image_key text not null,
  source_name text not null,
  source_url text not null check (source_url like 'https://%'),
  created_at timestamptz not null default now()
);
create index community_field_notes_group_date on public.community_field_notes(group_id, created_at desc);

create table public.field_note_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_field_notes on delete cascade,
  -- Null identifies an editorial reply by the group publishing the note.
  author_id uuid default auth.uid() references auth.users on delete cascade,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index field_note_comments_thread on public.field_note_comments(post_id, created_at);
create index field_note_comments_author on public.field_note_comments(author_id, created_at);
create table public.field_note_likes (
  post_id uuid not null references public.community_field_notes on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (post_id, user_id)
);
create index field_note_likes_member on public.field_note_likes(user_id);

alter table public.community_field_notes enable row level security;
alter table public.field_note_comments enable row level security;
alter table public.field_note_likes enable row level security;
revoke all on public.community_field_notes, public.field_note_comments, public.field_note_likes from public, anon, authenticated;
grant select on public.community_field_notes, public.field_note_comments to anon, authenticated;
grant select(post_id, user_id) on public.field_note_likes to anon, authenticated;
grant insert(post_id, body) on public.field_note_comments to authenticated;
grant insert(post_id), delete on public.field_note_likes to authenticated;
create policy "Read published field notes" on public.community_field_notes for select to anon, authenticated using (true);
create policy "Read field note comments" on public.field_note_comments for select to anon, authenticated using (true);
create policy "Comment on a field note" on public.field_note_comments for insert to authenticated with check (author_id = (select auth.uid()));
create policy "Read field note reactions" on public.field_note_likes for select to anon, authenticated using (true);
create policy "Like a field note" on public.field_note_likes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Remove own field note like" on public.field_note_likes for delete to authenticated using (user_id = (select auth.uid()));

insert into public.community_groups (id, name, category, description, image_key) values
  ('shoreline-notebook', 'Shoreline Notebook', 'Cleanup', 'Identify common beach litter and compare ways to keep it out of waterways.', 'marine-debris'),
  ('turtle-watch-circle', 'Turtle Watch Circle', 'Wildlife', 'Practice observing sea turtles without disturbing them.', 'green-turtle'),
  ('refill-workshop', 'Refill Workshop', 'Education', 'Compare reusable containers and local recycling guidance.', 'recycling-pet');

update public.community_groups set image_key = case id
  when 'da-nang-green-crew' then 'cleanup-beach'
  when 'ocean-guardians' then 'ocean-waves'
  when 'zero-waste-campus' then 'recycling-pet'
  when 'local-biodiversity-club' then 'green-turtle' end
where id in ('da-nang-green-crew','ocean-guardians','zero-waste-campus','local-biodiversity-club') and image_key is null;

with published as (
  insert into public.community_field_notes (group_id, title, body, image_key, source_name, source_url) values
    ('shoreline-notebook', 'What counts as marine debris?', 'A bottle cap, a length of fishing line and a lost net can all be marine debris. Small pieces matter too. During a shoreline survey, record what you actually see and where you found it.', 'marine-debris', 'NOAA Ocean Service', 'https://oceanservice.noaa.gov/facts/marinedebris.html'),
    ('turtle-watch-circle', 'Watch sea turtles from a distance', 'Give a surfacing turtle room to breathe. Stay back, use the zoom on your camera and leave its path to open water clear. Record observations without touching, chasing or feeding the animal.', 'green-turtle', 'NOAA Fisheries', 'https://www.fisheries.noaa.gov/topic/marine-life-viewing-guidelines'),
    ('refill-workshop', 'Can this bottle go in the recycling bin?', 'Look up the rules of the collection service you actually use. A resin number identifies a plastic material. Local programs decide which shapes and materials they accept. Empty the container before collection.', 'recycling-pet', 'US Environmental Protection Agency', 'https://www.epa.gov/recycle/how-do-i-recycle-common-recyclables')
  returning id, group_id
)
insert into public.field_note_comments (post_id, author_id, body)
select id, null, case group_id
  when 'shoreline-notebook' then 'Field note: A count of items and a weight describe different things. Include the unit when sharing your own survey.'
  when 'turtle-watch-circle' then 'Field note: If the animal changes its behaviour as you approach, back away. Follow the local viewing rules at the beach.'
  when 'refill-workshop' then 'Discussion prompt: Does your campus collect caps with bottles or separately? A link to the local collector’s instructions can help other members.' end
from published;

create or replace function public.ocean_badge_metrics(zone_name text default 'UTC') returns jsonb
language sql stable security invoker set search_path='' as $$
  with mine as (select auth.uid() as id),
  resolved as (
    select r.id, r.category, coalesce((select max(h.created_at) from public.report_status_history h
        where h.report_id = r.id and h.status = 'resolved'), r.created_at) as at
    from public.reports r where r.owner_id = (select id from mine) and r.status = 'resolved'
  ),
  attended as (select created_at as at from public.event_checkins where user_id = (select id from mine)),
  learned as (select completed_at as at from public.learning_progress where user_id = (select id from mine)),
  activity as (select at from resolved union all select at from attended union all select at from learned),
  days as (select distinct (at at time zone zone_name)::date as day from activity),
  islands as (select day - (row_number() over (order by day))::int as island from days),
  streaks as (select count(*) as length from islands group by island)
  select jsonb_build_object(
    'actions',(select count(*) from activity),
    'resolved',(select count(*) from resolved),
    'wildlife',(select count(*) from resolved where category='animal'),
    'recycling',(select count(*) from resolved where category='recycle'),
    'pollution',(select count(*) from resolved where category='pollution'),
    'events',(select count(*) from attended),
    'learning',(select count(*) from learned),
    'streak',coalesce((select max(length) from streaks),0),
    'posts',(select count(*) from public.community_posts where author_id=(select id from mine)),
    'comments',(select count(*) from public.post_comments where author_id=(select id from mine))
      + (select count(*) from public.field_note_comments where author_id=(select id from mine)),
    'saved',(select count(*) from public.saved_guides where user_id=(select id from mine)),
    'claims',(select count(*) from public.reward_claims where user_id=(select id from mine))
  );
$$;

create table private.field_note_like_times (
  post_id uuid not null, user_id uuid not null, liked_at timestamptz not null default now(),
  primary key(user_id,post_id),
  foreign key(post_id,user_id) references public.field_note_likes(post_id,user_id) on delete cascade
);
alter table private.field_note_like_times enable row level security;
revoke all on private.field_note_like_times from public, anon, authenticated;
grant select on private.field_note_like_times to authenticated;
create policy "Read own field note like times" on private.field_note_like_times for select to authenticated using (user_id = (select auth.uid()));
create function private.record_field_note_like_time() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into private.field_note_like_times(post_id,user_id) values (new.post_id,new.user_id);
  return new;
end;
$$;
revoke all on function private.record_field_note_like_time() from public, anon, authenticated;
create trigger record_field_note_like_time after insert on public.field_note_likes for each row execute function private.record_field_note_like_time();

create or replace function public.supported_posts_since(day_start timestamptz)
returns integer language sql stable security invoker set search_path = '' as $$
  select count(*)::integer from (
    select post_id from private.member_like_times
      where user_id = (select auth.uid()) and liked_at >= day_start
    union
    select post_id from public.post_comments
      where author_id = (select auth.uid()) and created_at >= day_start
    union
    select post_id from private.field_note_like_times
      where user_id = (select auth.uid()) and liked_at >= day_start
    union
    select post_id from public.field_note_comments
      where author_id = (select auth.uid()) and created_at >= day_start
  ) as supported;
$$;
