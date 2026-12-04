-- Keep the legacy installer examples for the project owner without presenting them as field records.
alter table public.events add column is_example boolean not null default false;
alter table public.impact_metrics add column is_example boolean not null default false;

update public.events set is_example = true
where owner_id is null and (title, description, location, capacity) in (
  ('Làm sạch bãi biển', 'Thu gom và phân loại rác cùng cộng đồng.', 'Bãi biển Tân Thành', 50),
  ('Đêm quan sát sinh vật biển', 'Tìm hiểu hệ sinh thái biển cùng chuyên gia.', 'Trạm nghiên cứu Cù Lao Chàm', 30)
);

-- Match the entire seven-day fixture. A genuine day with the same weight stays visible.
with sample(offset_days, total, plastic, organic, other) as (
  values (0,240,100,75,65),(1,310,130,95,85),(2,280,115,90,75),(3,390,165,115,110),
         (4,330,140,105,85),(5,480,200,150,130),(6,420,175,130,115)
), matches as (
  select m.id, m.metric_date - s.offset_days as starts_on
  from public.impact_metrics m join sample s
    on (m.total_kg,m.plastic_kg,m.organic_kg,m.other_kg) = (s.total,s.plastic,s.organic,s.other)
), full_weeks as (
  select starts_on from matches group by starts_on having count(*) = 7
)
update public.impact_metrics set is_example = true
where id in (select id from matches join full_weeks using (starts_on));

create policy "Keep example events off the public feed" on public.events
  as restrictive for select to anon, authenticated using (not is_example);
create policy "Keep example weights off the public dashboard" on public.impact_metrics
  as restrictive for select to anon, authenticated using (not is_example);

-- A network-wide daily weigh-in is authoritative for that UTC day. In its absence
-- use the latest measured organizer recap per event. Recyclable weight alone does
-- not identify plastic, organic or other material, so these weights remain unclassified.
create view public.measured_waste_by_day with (security_invoker = true) as
with latest as (
  select distinct on (r.event_id) r.event_id, (e.event_date at time zone 'UTC')::date as metric_date, r.total_kg
  from public.event_recaps r join public.events e on e.id = r.event_id and e.owner_id = r.author_id
  where not e.is_example and e.event_date <= now() and r.total_kg is not null
  order by r.event_id, r.created_at desc, r.id desc
), measured as (
  select metric_date, total_kg, plastic_kg, organic_kg, other_kg
  from public.impact_metrics where not is_example and metric_date <= (now() at time zone 'UTC')::date
)
select metric_date, total_kg, plastic_kg, organic_kg, other_kg from measured
union all
select l.metric_date, sum(l.total_kg), 0::numeric, 0::numeric, 0::numeric from latest l
where not exists (select 1 from measured m where m.metric_date = l.metric_date)
group by l.metric_date;
grant select(is_example) on public.events, public.impact_metrics to anon, authenticated;
grant select on public.measured_waste_by_day to anon, authenticated;
