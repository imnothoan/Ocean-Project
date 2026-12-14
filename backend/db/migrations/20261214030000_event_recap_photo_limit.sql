-- Recaps may carry up to ten photos. Replaces the earlier four-photo limit (a no-op on fresh databases).
alter table public.event_recaps drop constraint if exists event_recaps_photo_paths_check;
alter table public.event_recaps add constraint event_recaps_photo_paths_check check (cardinality(photo_paths) <= 10);
