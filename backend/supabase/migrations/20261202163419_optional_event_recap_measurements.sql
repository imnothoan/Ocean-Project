-- Measurements recorded by the organizer. Older recaps have no headcount or area reading.
alter table public.event_recaps
  add column participant_count integer check (participant_count >= 0),
  add column restored_area_m2 numeric check (restored_area_m2 >= 0 and restored_area_m2 < 'Infinity'::numeric);

-- A narrative, area measurement or headcount can be published without a scale reading.
alter table public.event_recaps
  drop constraint event_recaps_check,
  add constraint event_recaps_recyclable_weight_check check (
    recyclable_kg is null or
    (total_kg is not null and recyclable_kg >= 0 and recyclable_kg <= total_kg)
  );
