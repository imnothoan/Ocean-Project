-- An organizer reviewing registrations can see the profile photo of anyone registered for their events.
create policy "organizers view registrant photos" on storage.objects for select to authenticated
using (
  bucket_id = 'profile-photos'
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar$'
  and exists(
    select 1 from public.event_registrations r join public.events e on e.id = r.event_id
    where r.owner_id = split_part(name, '/', 1)::uuid and e.owner_id = (select auth.uid())
  )
);
