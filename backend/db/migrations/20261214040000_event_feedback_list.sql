-- Feedback with a written note is shown on the event recap, with the author's name.
-- event_feedback itself stays private to its author, so the recap reads it through this function.
create function public.event_feedback_list(target uuid)
returns table(user_id uuid, display_name text, rating integer, thoughts text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.user_id, coalesce(nullif(btrim(p.display_name), ''), 'Volunteer'), f.rating, btrim(f.thoughts), f.created_at
    from public.event_feedback f
    left join public.ocean_profiles p on p.id = f.user_id
   where f.event_id = target and btrim(f.thoughts) <> ''
   order by f.created_at desc
   limit 50;
$$;
revoke all on function public.event_feedback_list(uuid) from public, anon;
grant execute on function public.event_feedback_list(uuid) to authenticated;

-- Organizers and administrators can leave feedback too; everyone else still needs to have checked in.
alter policy "attendees submit feedback" on public.event_feedback
  with check (
    user_id = (select auth.uid())
    and (
      exists (select 1 from public.event_checkins c where c.event_id = event_feedback.event_id and c.user_id = (select auth.uid()))
      or exists (select 1 from public.events e where e.id = event_feedback.event_id and e.owner_id = (select auth.uid()))
      or ((select auth.jwt())->'app_metadata'->>'role') = 'admin'
    )
  );
alter policy "attendees revise feedback" on public.event_feedback
  with check (
    user_id = (select auth.uid())
    and (
      exists (select 1 from public.event_checkins c where c.event_id = event_feedback.event_id and c.user_id = (select auth.uid()))
      or exists (select 1 from public.events e where e.id = event_feedback.event_id and e.owner_id = (select auth.uid()))
      or ((select auth.jwt())->'app_metadata'->>'role') = 'admin'
    )
  );
