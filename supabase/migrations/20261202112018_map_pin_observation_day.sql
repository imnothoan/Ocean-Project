-- Publish the local observation day. Older reports with ambiguous date text keep the submission day.
create or replace function private.sync_published_map_pin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  parts text[];
  observed date := (new.created_at at time zone 'UTC')::date;
  day_value text := new.details->>'observedOn';
  lat numeric;
  lon numeric;
  precision_places integer := case when new.category = 'animal' then 1 else 2 end;
begin
  if new.share_map_pin and new.status in ('reviewing','resolved') then
    parts := regexp_match(new.location, '^\s*(-?[0-9]{1,3}(?:\.[0-9]{1,12})?)\s*,\s*(-?[0-9]{1,3}(?:\.[0-9]{1,12})?)\s*$');
    if parts is not null then
      lat := parts[1]::numeric;
      lon := parts[2]::numeric;
      if abs(lat)<=90 and abs(lon)<=180 then
        if day_value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and pg_input_is_valid(day_value, 'date') then
          -- A reporter east of UTC can already be on the following calendar day.
          if day_value::date <= ((new.created_at at time zone 'UTC') + interval '14 hours')::date then
            observed := day_value::date;
          end if;
        end if;
        insert into public.published_map_reports(id,category,status,latitude,longitude,observed_on,severity,waste)
        values (new.id,new.category,new.status,round(lat,precision_places),round(lon,precision_places),
          observed,
          case when new.details->>'severity' in ('Low','Moderate','High','Critical') then new.details->>'severity' end,
          array(select item from unnest(string_to_array(new.details->>'waste','|')) as item
              where item in ('Plastic','Fishing gear','Oil / chemical','Glass','Metal','Mixed','Industrial','Other')))
        on conflict (id) do update set category=excluded.category, status=excluded.status, latitude=excluded.latitude,
          longitude=excluded.longitude, observed_on=excluded.observed_on, severity=excluded.severity, waste=excluded.waste;
        return new;
      end if;
    end if;
  end if;
  delete from public.published_map_reports where id=new.id;
  return new;
end;
$$;
revoke all on function private.sync_published_map_pin() from public, anon, authenticated;
