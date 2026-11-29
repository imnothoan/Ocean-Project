-- A class campaign can accept private promises of support without a cash target.
alter table public.fundraising_campaigns alter column goal_usd drop not null;
alter table public.fundraising_campaigns add column image_key text;

alter table public.donations drop constraint donations_status_check;
alter table public.donations add constraint donations_status_check
  check (status in ('pledged', 'pending', 'confirmed', 'failed'));
alter table public.donations alter column status set default 'pledged';
-- Older versions of the phone app still submit pending. Both writes belong to the caller.
alter policy "authenticated can create own donations" on public.donations
  with check (donor_id = (select auth.uid()) and status in ('pledged', 'pending'));

with campaign as (
  insert into public.fundraising_campaigns
    (name, category, description, organizer, image_key, published_at)
  values (
    'Coastal cleanup pledge board', 'Cleanups',
    'Record your intention to support coastal cleanups. This Ocean Project classroom initiative keeps a private record of your pledge and lets you share an acknowledgment.',
    'Ocean Project · UX/UI class', 'marine-debris', now()
  ) returning id
)
insert into public.campaign_updates (campaign_id, title, body, kind, published_at)
select id, 'Pledge board opened',
  'Members can choose an amount in USD and save a personal pledge. Each acknowledgment includes the campaign, date and reference. The board records intentions only.',
  'update', now() from campaign;
