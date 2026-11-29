alter table public.events
  add column difficulty text check(difficulty in ('Easy','Moderate','Advanced')),
  add column latitude double precision check(latitude between -90 and 90),
  add column longitude double precision check(longitude between -180 and 180),
  add constraint event_coordinate_pair check((latitude is null) = (longitude is null));
grant insert(difficulty,latitude,longitude), update(difficulty,latitude,longitude) on public.events to authenticated;
