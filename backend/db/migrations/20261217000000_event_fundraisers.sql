-- Event donation campaigns paid by VietQR bank transfer to the organizer's own account.
-- The app never holds the money and cannot read the organizer's bank statement, so a
-- donation is recorded as "pending" with a unique transfer code that the donor's bank
-- app carries in the transfer description. The organizer checks their bank app and
-- confirms (or rejects) each one. Only confirmed donations count toward the goal.

create table public.event_fundraisers (
  event_id uuid primary key references public.events(id) on delete cascade,
  -- NAPAS bank identification number, e.g. 970422 for MB.
  bank_bin text not null check (bank_bin ~ '^[0-9]{6}$'),
  account_number text not null check (account_number ~ '^[0-9A-Z]{4,19}$'),
  -- Upper case without diacritics, as Vietnamese banks print it.
  account_name text not null check (account_name ~ '^[A-Z0-9 ]{2,70}$' and account_name = trim(account_name)),
  goal_vnd bigint check (goal_vnd is null or goal_vnd between 1000 and 1000000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.event_fundraisers enable row level security;
revoke all on public.event_fundraisers from public, anon, authenticated;
-- The account details are public: every donor needs them to transfer.
grant select on public.event_fundraisers to anon, authenticated;
grant insert(event_id, bank_bin, account_number, account_name, goal_vnd),
  update(bank_bin, account_number, account_name, goal_vnd, updated_at),
  delete on public.event_fundraisers to authenticated;

create policy "read event fundraisers" on public.event_fundraisers for select
  to anon, authenticated using (true);
create policy "organizers add a fundraiser to their event" on public.event_fundraisers for insert
  to authenticated with check (
    ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
    and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
  );
create policy "organizers change their fundraiser" on public.event_fundraisers for update
  to authenticated
  using (
    ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
    and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
  )
  with check (
    ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
    and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
  );
create policy "organizers remove their fundraiser" on public.event_fundraisers for delete
  to authenticated using (
    ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
    and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
  );

-- Donations reference the event, so turning the fundraiser off keeps the records.
create table public.event_donations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  donor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  donor_name text not null check (char_length(trim(donor_name)) between 1 and 80),
  amount_vnd bigint not null check (amount_vnd between 1000 and 1000000000),
  note text not null default '' check (char_length(note) <= 300),
  -- The app makes it for the QR before the donor transfers (the trigger fills it for cash
  -- records); the donor's bank app carries it in the transfer description.
  transfer_code text not null unique check (transfer_code ~ '^OCP[A-Z0-9]{6}$'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  -- Cash or other transfers the organizer recorded themself.
  manual boolean not null default false,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);
create index event_donations_event_idx on public.event_donations(event_id, created_at desc);
create index event_donations_donor_idx on public.event_donations(donor_id, created_at desc);
alter table public.event_donations enable row level security;
revoke all on public.event_donations from public, anon, authenticated;
grant select on public.event_donations to authenticated;
grant insert(id, event_id, donor_name, amount_vnd, note, transfer_code, status, manual),
  update(status) on public.event_donations to authenticated;

create policy "donors and organizers read donations" on public.event_donations for select
  to authenticated using (
    donor_id = (select auth.uid())
    or exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
  );
-- A member records a pending transfer; the organizer may record a confirmed cash gift.
create policy "record a donation" on public.event_donations for insert
  to authenticated with check (
    donor_id = (select auth.uid())
    and exists (select 1 from public.event_fundraisers f where f.event_id = event_donations.event_id)
    and (
      (not manual and status = 'pending')
      or (
        manual and status = 'confirmed'
        and ((select auth.jwt())->'app_metadata'->>'role') in ('ctv', 'admin')
        and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid()))
      )
    )
  );
create policy "organizers review donations" on public.event_donations for update
  to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));

-- Short code without look-alike characters (no I, O, 0 or 1). Security definer so the
-- uniqueness check sees every donation, not only the caller's.
create function private.stamp_event_donation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  if tg_op = 'INSERT' then
    while new.transfer_code is null loop
      code := 'OCP';
      for i in 1..6 loop
        code := code || substr(alphabet, 1 + floor(random() * 32)::int, 1);
      end loop;
      if not exists (select 1 from public.event_donations d where d.transfer_code = code) then
        new.transfer_code := code;
      end if;
    end loop;
    if new.manual then
      new.reviewed_at := now();
      new.reviewed_by := auth.uid();
    end if;
  elsif new.status is distinct from old.status then
    new.reviewed_at := case when new.status = 'pending' then null else now() end;
    new.reviewed_by := case when new.status = 'pending' then null else auth.uid() end;
  end if;
  return new;
end $$;
revoke all on function private.stamp_event_donation() from public, anon, authenticated;
create trigger stamp_event_donation before insert or update on public.event_donations
  for each row execute function private.stamp_event_donation();

-- Public totals: confirmed money counts toward the goal; pending is shown separately.
create function public.event_fundraiser_progress(target uuid)
returns table (raised_vnd bigint, pending_vnd bigint, supporters integer)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(sum(d.amount_vnd) filter (where d.status = 'confirmed'), 0)::bigint,
    coalesce(sum(d.amount_vnd) filter (where d.status = 'pending'), 0)::bigint,
    (count(*) filter (where d.status = 'confirmed'))::integer
  from public.event_donations d
  where d.event_id = target
$$;
revoke all on function public.event_fundraiser_progress(uuid) from public;
grant execute on function public.event_fundraiser_progress(uuid) to anon, authenticated;
