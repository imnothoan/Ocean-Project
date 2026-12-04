create table public.coastal_observations (
  id text primary key, kind text not null check (kind in ('sediment','wildlife')),
  title text not null, subtitle text not null, observed_period text not null check (observed_period ~ '^[0-9]{4}-(0[1-9]|1[0-2])(-[0-3][0-9])?$'),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  citation text not null, source_url text not null check(source_url like 'https://%')
);
alter table public.coastal_observations enable row level security;
revoke all on public.coastal_observations from public, anon, authenticated;
grant select on public.coastal_observations to anon, authenticated;
create policy "Read coastal research observations" on public.coastal_observations for select to anon, authenticated using(true);

-- Table 1. Fieldwork month and eight named sediment sampling sites, not a per-site pollution score.
insert into public.coastal_observations
select 'dn-sediment-'||site,'sediment',beach,'Shoreline sediment sampling site '||upper(site),'2019-11',lat,lon,
  'Tran Nguyen and colleagues · Marine Pollution Bulletin (2020), Table 1','https://doi.org/10.1016/j.marpolbul.2020.111768'
from (values
 ('b1','Tân Trà beach',15.98817,108.27746), ('b2','Sơn Thủy beach',16.01744,108.26330),
 ('b3','Mỹ Khê beach',16.04755,108.25047), ('b4','Phạm Văn Đồng beach',16.07102,108.24661),
 ('b5','Thọ Quang beach',16.10054,108.25714), ('b6','Thanh Khê beach',16.07312,108.19404),
 ('b7','Hòa Minh beach',16.08224,108.16564), ('b8','Nam Ô beach',16.12633,108.12457)
) as sites(site,beach,lat,lon);

-- eBird Basic Dataset in GBIF. Credit and individual record travel with every pin.
-- Publish coarse 0.1-degree coordinates for wildlife and leave observer accounts out of the app.
insert into public.coastal_observations
select 'gbif-'||occurrence,'wildlife',common,scientific,observed,lat,lon,
 'Cornell Lab of Ornithology · eBird Basic Dataset via GBIF · CC BY 4.0 (coordinates rounded)',
 'https://www.gbif.org/occurrence/'||occurrence
from (values
 ('6773786684','Whiskered Tern','Chlidonias hybrida','2025-01-21',16.1,108.2),
 ('6639422282','Little Tern','Sternula albifrons','2025-04-13',16.1,108.3),
 ('6717823821','Black-naped Tern','Sterna sumatrana','2025-05-18',15.9,108.4),
 ('6718659657','Bridled Tern','Onychoprion anaethetus','2025-05-18',15.9,108.4),
 ('6629191515','White-winged Tern','Chlidonias leucopterus','2025-09-06',15.9,108.3)
) as sightings(occurrence,common,scientific,observed,lat,lon);
