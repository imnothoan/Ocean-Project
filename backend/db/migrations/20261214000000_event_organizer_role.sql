-- Only volunteer organizers (ctv) and administrators can create or edit events.
-- The role is app_metadata.role in the JWT, set server-side (never by the member).
-- Recaps, approvals and check-in codes already require owning the event, so they follow.
alter policy "authenticated can create own events" on public.events
  with check (
    owner_id = (select auth.uid())
    and ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
  );

alter policy "authenticated can update own events" on public.events
  using (
    owner_id = (select auth.uid())
    and ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
  )
  with check (
    owner_id = (select auth.uid())
    and ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
  );
