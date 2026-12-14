-- An organizer (ctv) or administrator can delete their own event. Registrations, check-ins, feedback,
-- messages, recaps and packing items go with it (they reference events on delete cascade).
grant delete on public.events to authenticated;
drop policy if exists "organizers delete own events" on public.events;
create policy "organizers delete own events" on public.events for delete to authenticated
  using (
    owner_id = (select auth.uid())
    and ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
  );
