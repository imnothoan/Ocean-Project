set local lock_timeout = '3s';
-- Public discussions. A group remains readable by everyone, but only members can post in it.
alter table public.community_posts add column group_id text references public.community_groups(id);
create index community_posts_group_date on public.community_posts(group_id, created_at desc)
  where group_id is not null;
create policy "post within a joined group" on public.community_posts as restrictive
  for insert to authenticated with check (
    group_id is null or exists (select 1 from public.community_group_members m
      where m.group_id = community_posts.group_id and m.user_id = (select auth.uid()))
  );

-- Limit writes to the editable text. In particular do not allow parent, author, photo path or date changes.
revoke update, truncate, trigger, references on public.community_posts, public.post_comments from public, anon, authenticated;
revoke insert, delete on public.community_posts, public.post_comments from public, anon;
revoke insert on public.post_comments from authenticated;
grant insert, delete on public.community_posts to authenticated;
grant update(body, topic, location, mention) on public.community_posts to authenticated;
create policy "edit own post" on public.community_posts for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "remove own post or moderate" on public.community_posts for delete to authenticated
  using (author_id = (select auth.uid()) or ((select auth.jwt())->'app_metadata'->>'role') = 'admin');

-- A reply cannot target a different post. Keep other people's replies when a parent is removed.
alter table public.post_comments add column parent_id uuid,
  add unique(post_id, id), add check(parent_id is distinct from id),
  add foreign key (post_id, parent_id) references public.post_comments(post_id, id) on delete set null (parent_id);
alter table public.field_note_comments add column parent_id uuid,
  add unique(post_id, id), add check(parent_id is distinct from id),
  add foreign key (post_id, parent_id) references public.field_note_comments(post_id, id) on delete set null (parent_id);
create index post_comments_parent on public.post_comments(post_id, parent_id);
create index field_note_comments_parent on public.field_note_comments(post_id, parent_id);
grant insert(post_id, body, parent_id), update(body), delete
  on public.post_comments, public.field_note_comments to authenticated;
create policy "edit own comment" on public.post_comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "remove own comment" on public.post_comments for delete to authenticated
  using (author_id = (select auth.uid()));
create policy "edit own field comment" on public.field_note_comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "remove own field comment" on public.field_note_comments for delete to authenticated
  using (author_id = (select auth.uid()));

-- Only moderators can read the queue. Do not publish reporter identities in the feed.
create table public.community_flags (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam','abuse','unsafe','other')),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
create index community_flags_age on public.community_flags(created_at, id);
create index community_flags_reporter on public.community_flags(reporter_id);
alter table public.community_flags enable row level security;
revoke all on public.community_flags from public, anon, authenticated;
grant insert(post_id, reason), select(id, post_id, reason, created_at), delete on public.community_flags to authenticated;
create policy "report someone else's post" on public.community_flags for insert to authenticated
  with check (reporter_id = (select auth.uid()) and exists(
    select 1 from public.community_posts p where p.id = community_flags.post_id and p.author_id <> (select auth.uid())));
create policy "moderators read flags" on public.community_flags for select to authenticated
  using (((select auth.jwt())->'app_metadata'->>'role') = 'admin');
create policy "moderators dismiss flags" on public.community_flags for delete to authenticated
  using (((select auth.jwt())->'app_metadata'->>'role') = 'admin');

create function public.community_review_queue()
returns table(id uuid, post_id uuid, reason text, created_at timestamptz, body text, topic text, author text, photo_paths text[])
language plpgsql stable security invoker set search_path = '' as $$
begin
  if auth.uid() is null or (auth.jwt()->'app_metadata'->>'role') is distinct from 'admin' then
    raise exception 'Administrator role required.' using errcode = '42501';
  end if;
  return query select f.id, f.post_id, f.reason, f.created_at, p.body, p.topic, pr.display_name, p.photo_paths
    from public.community_flags f join public.community_posts p on p.id = f.post_id
    left join public.ocean_profiles pr on pr.id = p.author_id
    order by f.created_at, f.id limit 100;
end;
$$;
revoke all on function public.community_review_queue() from public, anon;
grant execute on function public.community_review_queue() to authenticated;

-- A moderator can clean up a removed post's media, never profile or report evidence.
create policy "moderators list removed post photos" on storage.objects for select to authenticated using (
  bucket_id = 'community-photos' and (select auth.jwt())->'app_metadata'->>'role' = 'admin'
  and not exists (select 1 from public.community_posts p where p.id::text = split_part(storage.objects.name, '/', 2)));
create policy "moderators remove deleted post photos" on storage.objects for delete to authenticated using (
  bucket_id = 'community-photos' and (select auth.jwt())->'app_metadata'->>'role' = 'admin'
  and not exists (select 1 from public.community_posts p where p.id::text = split_part(storage.objects.name, '/', 2)));
