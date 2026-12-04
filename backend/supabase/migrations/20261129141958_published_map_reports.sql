-- Existing reports stay private until their author explicitly shares a pin and a reviewer accepts it.
alter table public.reports add column share_map_pin boolean not null default false;
grant insert (share_map_pin), update (share_map_pin) on public.reports to authenticated;

create table public.published_map_reports (
  id uuid primary key references public.reports(id) on delete cascade,
  category text not null,
  status text not null,
  latitude numeric not null,
  longitude numeric not null,
  observed_on date not null,
  severity text,
  waste text[]
);
alter table public.published_map_reports enable row level security;
revoke all on public.published_map_reports from public, anon, authenticated;
grant select on public.published_map_reports to anon, authenticated;
create policy "Read shared coastal pins" on public.published_map_reports for select to anon, authenticated using (true);

create or replace function private.sync_published_map_pin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  parts text[];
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
        insert into public.published_map_reports(id,category,status,latitude,longitude,observed_on,severity,waste)
        values (new.id,new.category,new.status,round(lat,precision_places),round(lon,precision_places),
          (new.created_at at time zone 'UTC')::date,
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
create trigger sync_published_map_pin after insert or update of share_map_pin,category,status,location,details,created_at
on public.reports for each row execute function private.sync_published_map_pin();

-- A reporter can withdraw a pin after moderation without reopening the reviewed report for editing.
create or replace function private.set_my_map_pin(target uuid, visible boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.reports set share_map_pin=visible where id=target and owner_id=(select auth.uid());
  if not found then raise exception 'Report not found' using errcode='P0002'; end if;
end;
$$;
revoke all on function private.set_my_map_pin(uuid,boolean) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.set_my_map_pin(uuid,boolean) to authenticated;
create or replace function public.set_my_map_pin(target uuid, visible boolean) returns void
language sql security invoker set search_path = '' as $$
  select private.set_my_map_pin(target,visible);
$$;
revoke all on function public.set_my_map_pin(uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_my_map_pin(uuid,boolean) to authenticated;
