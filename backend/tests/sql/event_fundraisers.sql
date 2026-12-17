begin;
do $$
declare
  organizer uuid := gen_random_uuid();
  donor uuid := gen_random_uuid();
  stranger uuid := gen_random_uuid();
  activity uuid;
  gift uuid;
  cash uuid;
  code text;
  affected integer;
  totals record;
begin
  insert into auth.users (id) values (organizer), (donor), (stranger);
  perform set_config('request.jwt.claims', json_build_object('sub',organizer,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  set local role authenticated;
  insert into public.events(owner_id, title, location, event_date)
  values(organizer,'Fundraiser','Meeting point',now()+interval '1 day') returning id into activity;

  -- Nobody can give before the organizer adds an account.
  perform set_config('request.jwt.claims', json_build_object('sub',donor,'role','authenticated','app_metadata','{}'::json)::text, true);
  begin
    insert into public.event_donations(event_id, donor_name, amount_vnd) values (activity, 'Donor', 50000);
    raise exception 'A donation was accepted without a fundraiser';
  exception when insufficient_privilege then null;
  end;

  -- Another member cannot attach their own account to the event.
  perform set_config('request.jwt.claims', json_build_object('sub',stranger,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  begin
    insert into public.event_fundraisers(event_id, bank_bin, account_number, account_name)
    values (activity, '970422', '0312345344', 'SOMEONE ELSE');
    raise exception 'Someone else attached an account to the event';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub',organizer,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  insert into public.event_fundraisers(event_id, bank_bin, account_number, account_name, goal_vnd)
  values (activity, '970422', '0312345344', 'TRINH XUAN HOA', 1000000);

  -- The donor records a pending transfer and receives a server-made code.
  perform set_config('request.jwt.claims', json_build_object('sub',donor,'role','authenticated','app_metadata','{}'::json)::text, true);
  insert into public.event_donations(event_id, donor_name, amount_vnd) values (activity, 'Donor', 200000)
  returning id, transfer_code into gift, code;
  if code !~ '^OCP[A-HJ-NP-Z2-9]{6}$' then raise exception 'Unexpected transfer code %', code; end if;
  -- The app may supply the code it already showed in the QR, but never a used one.
  begin
    insert into public.event_donations(event_id, donor_name, amount_vnd, transfer_code) values (activity, 'Donor', 1000, code);
    raise exception 'A transfer code was used twice';
  exception when unique_violation then null;
  end;
  begin
    insert into public.event_donations(event_id, donor_name, amount_vnd, status) values (activity, 'Donor', 900000, 'confirmed');
    raise exception 'A donor confirmed their own donation';
  exception when insufficient_privilege then null;
  end;
  update public.event_donations set status = 'confirmed' where id = gift;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'A donor reviewed their own donation'; end if;
  select * into totals from public.event_fundraiser_progress(activity);
  if totals.raised_vnd <> 0 or totals.pending_vnd <> 200000 then raise exception 'Pending money counted as raised'; end if;

  -- Others cannot read the donor's record.
  perform set_config('request.jwt.claims', json_build_object('sub',stranger,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  if exists (select 1 from public.event_donations where id = gift) then raise exception 'A stranger read a donation'; end if;
  update public.event_donations set status = 'confirmed' where id = gift;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'A stranger confirmed a donation'; end if;

  -- The organizer confirms it and records a cash gift.
  perform set_config('request.jwt.claims', json_build_object('sub',organizer,'role','authenticated','app_metadata',json_build_object('role','ctv'))::text, true);
  update public.event_donations set status = 'confirmed' where id = gift;
  if not exists (select 1 from public.event_donations where id = gift and reviewed_by = organizer and reviewed_at is not null) then
    raise exception 'The review was not stamped';
  end if;
  insert into public.event_donations(event_id, donor_name, amount_vnd, status, manual)
  values (activity, 'Cash box', 50000, 'confirmed', true) returning id into cash;
  select * into totals from public.event_fundraiser_progress(activity);
  if totals.raised_vnd <> 250000 or totals.pending_vnd <> 0 or totals.supporters <> 2 then
    raise exception 'Unexpected totals %', totals;
  end if;

  -- Turning donations off keeps the records.
  delete from public.event_fundraisers where event_id = activity;
  if (select count(*) from public.event_donations where event_id = activity) <> 2 then
    raise exception 'Removing the fundraiser deleted donations';
  end if;
  reset role;
end $$;
rollback;
