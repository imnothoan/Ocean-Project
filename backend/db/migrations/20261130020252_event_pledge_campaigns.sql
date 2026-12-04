alter table public.events add column pledge_campaign_id uuid
  references public.fundraising_campaigns(id) on delete set null;

create index events_pledge_campaign_idx on public.events(pledge_campaign_id)
  where pledge_campaign_id is not null;

grant select(pledge_campaign_id) on public.events to anon, authenticated;
grant insert(pledge_campaign_id), update(pledge_campaign_id) on public.events to authenticated;

create function public.validate_event_pledge_campaign() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.pledge_campaign_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.pledge_campaign_id is not distinct from old.pledge_campaign_id then
    return new;
  end if;
  if not exists (
    select 1 from public.fundraising_campaigns c
    where c.id = new.pledge_campaign_id and c.published_at <= now()
  ) then
    raise exception using errcode='23514', message='Choose a published pledge campaign.';
  end if;
  return new;
end;
$$;

revoke all on function public.validate_event_pledge_campaign() from public, anon, authenticated;
create trigger validate_event_pledge_campaign
  before insert or update of pledge_campaign_id on public.events
  for each row execute function public.validate_event_pledge_campaign();
