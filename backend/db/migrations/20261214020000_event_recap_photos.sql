-- A recap can carry several photos (up to ten). photo_path stays as the first photo for older clients.
alter table public.event_recaps
  add column if not exists photo_paths text[] not null default '{}'
  check (cardinality(photo_paths) <= 10);

update public.event_recaps
   set photo_paths = array[photo_path]
 where photo_path is not null and cardinality(photo_paths) = 0;
