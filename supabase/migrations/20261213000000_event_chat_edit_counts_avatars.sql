-- Event chat: authors can edit or remove their own messages. A removed message keeps its row
-- (so the timeline stays in order) but its text is replaced and deleted_at is set.
alter table public.event_messages
  add column edited_at timestamptz,
  add column deleted_at timestamptz;

create policy "authors edit own messages" on public.event_messages for update to authenticated
using (user_id = (select auth.uid()) and deleted_at is null and private.is_event_member(event_id))
with check (user_id = (select auth.uid()) and private.is_event_member(event_id));
grant update (body, edited_at, deleted_at) on public.event_messages to authenticated;

-- Approved headcount per event for ranking featured events. No personal data is returned.
create function public.event_participant_counts()
returns table(event_id uuid, participants integer)
language sql stable security definer set search_path = '' as $$
  select r.event_id, count(*)::integer
    from public.event_registrations r
    where r.status = 'approved'
    group by r.event_id;
$$;
revoke all on function public.event_participant_counts() from public;
grant execute on function public.event_participant_counts() to anon, authenticated;

-- Members of the same event can view each other's profile photo.
create function private.shares_event_with(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from public.events e
    where (e.owner_id = other
        or exists(select 1 from public.event_registrations r
                  where r.event_id = e.id and r.owner_id = other and r.status = 'approved'))
      and private.is_event_member(e.id)
  );
$$;
revoke all on function private.shares_event_with(uuid) from public, anon;
grant execute on function private.shares_event_with(uuid) to authenticated;

create policy "event teammates view profile photo" on storage.objects for select to authenticated
using (
  bucket_id = 'profile-photos'
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar$'
  and private.shares_event_with(split_part(name, '/', 1)::uuid)
);
