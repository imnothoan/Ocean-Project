-- Personal packing progress is independent of registration and visible only to its owner.
create table public.event_packing_items (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  item_name text not null check (btrim(item_name) <> ''),
  primary key (owner_id, event_id, item_name)
);
create index event_packing_items_event_id_idx on public.event_packing_items(event_id);
alter table public.event_packing_items enable row level security;
revoke all on public.event_packing_items from public, anon, authenticated;
grant select, delete on public.event_packing_items to authenticated;
grant insert (event_id, item_name) on public.event_packing_items to authenticated;
create policy "Read own packing items" on public.event_packing_items for select to authenticated
using (owner_id = (select auth.uid()));
create policy "Pack an item for a visible event" on public.event_packing_items for insert to authenticated
with check (owner_id = (select auth.uid()) and exists (select 1 from public.events e where e.id = event_id));
create policy "Unpack own items" on public.event_packing_items for delete to authenticated
using (owner_id = (select auth.uid()));
