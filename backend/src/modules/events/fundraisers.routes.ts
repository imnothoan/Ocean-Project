import { Router } from 'express';
import { forRequest, one } from '../../db/request.js';
import { requireOrganizer, requireUser } from '../../middleware/auth.js';
import {
  donationBody,
  donationColumns,
  fundraiserBody,
  fundraiserColumns,
  manualDonationBody,
  myDonationColumns,
  orderFundraisers,
  type OpenFundraiser,
  noProgress,
  reviewBody,
  type Progress,
} from './fundraiserFields.js';

/**
 * Event donations by VietQR transfer to the organizer's own account. A donation stays
 * "pending" until the organizer finds its transfer code in their bank app and confirms it.
 */
export const fundraiserRoutes = Router();

// Every event that takes donations, with its organizer and confirmed totals. Public.
fundraiserRoutes.get('/fundraisers', async (req, res) => {
  const { rows } = await forRequest(req, (db) =>
    db.query<OpenFundraiser>(
      `select e.id as event_id, e.title, e.category, e.cover_path, e.location, e.event_date, e.ended_at,
         coalesce(p.display_name, '') as organizer_name, f.goal_vnd,
         progress.raised_vnd, progress.pending_vnd, progress.supporters
       from public.event_fundraisers f
       join public.events e on e.id = f.event_id
       left join public.ocean_profiles p on p.id = e.owner_id
       cross join lateral public.event_fundraiser_progress(e.id) progress`,
    ),
  );
  res.json(orderFundraisers(rows));
});

// Every donation the signed-in member made, with the event it went to.
fundraiserRoutes.get('/donations/mine', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, (db) =>
    db.query(
      `select ${myDonationColumns} from public.event_donations d
       join public.events e on e.id = d.event_id
       where d.donor_id = auth.uid() order by d.created_at desc, d.id`,
    ),
  );
  res.json(rows);
});

fundraiserRoutes.get('/:id/fundraiser', async (req, res) => {
  const result = await forRequest(req, async (db) => {
    const found = await db.query(`select ${fundraiserColumns} from public.event_fundraisers where event_id = $1`, [
      req.params.id,
    ]);
    if (!found.rows[0]) return { fundraiser: null, progress: noProgress };
    const totals = await db.query<Progress>('select * from public.event_fundraiser_progress($1)', [req.params.id]);
    return { fundraiser: found.rows[0], progress: totals.rows[0] ?? noProgress };
  });
  res.json(result);
});

fundraiserRoutes.put('/:id/fundraiser', requireUser, requireOrganizer, async (req, res) => {
  const body = fundraiserBody.parse(req.body);
  const row = await forRequest(req, async (db) =>
    one(
      (
        await db.query(
          `insert into public.event_fundraisers (event_id, bank_bin, account_number, account_name, goal_vnd)
           values ($1, $2, $3, $4, $5)
           on conflict (event_id) do update set bank_bin = excluded.bank_bin, account_number = excluded.account_number,
             account_name = excluded.account_name, goal_vnd = excluded.goal_vnd, updated_at = now()
           returning ${fundraiserColumns}`,
          [req.params.id, body.bank_bin, body.account_number, body.account_name, body.goal_vnd],
        )
      ).rows,
      'Only the organizer can change donations for this event.',
    ),
  );
  res.json(row);
});

// Turning donations off keeps the donation records.
fundraiserRoutes.delete('/:id/fundraiser', requireUser, requireOrganizer, async (req, res) => {
  await forRequest(req, (db) => db.query('delete from public.event_fundraisers where event_id = $1', [req.params.id]));
  res.json({ ok: true });
});

// The organizer sees every donation to the event; anyone else only their own.
fundraiserRoutes.get('/:id/donations', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, (db) =>
    db.query(
      `select ${donationColumns} from public.event_donations where event_id = $1 order by created_at desc, id`,
      [req.params.id],
    ),
  );
  res.json(rows);
});

// Recorded when the donor says they transferred. The app sends its own id so a retry
// does not record the donation twice.
fundraiserRoutes.post('/:id/donations', requireUser, async (req, res) => {
  const body = donationBody.parse(req.body);
  const result = await forRequest(req, async (db) => {
    const inserted = await db.query(
      `insert into public.event_donations (id, event_id, donor_name, amount_vnd, note, transfer_code)
       values (coalesce($1, gen_random_uuid()), $2, $3, $4, $5, $6)
       on conflict (id) do nothing returning ${donationColumns}`,
      [body.id ?? null, req.params.id, body.donor_name, body.amount_vnd, body.note, body.transfer_code],
    );
    if (inserted.rows[0]) return { status: 201, row: inserted.rows[0] };
    const existing = await db.query(
      `select ${donationColumns} from public.event_donations where id = $1 and donor_id = auth.uid()`,
      [body.id],
    );
    return { status: 200, row: one(existing.rows) };
  });
  res.status(result.status).json(result.row);
});

// Cash or a transfer made outside the app, recorded as already received.
fundraiserRoutes.post('/:id/donations/manual', requireUser, requireOrganizer, async (req, res) => {
  const body = manualDonationBody.parse(req.body);
  const row = await forRequest(req, async (db) =>
    one(
      (
        await db.query(
          `insert into public.event_donations (event_id, donor_name, amount_vnd, note, status, manual)
           values ($1, $2, $3, $4, 'confirmed', true) returning ${donationColumns}`,
          [req.params.id, body.donor_name, body.amount_vnd, body.note],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

fundraiserRoutes.patch('/donations/:donationId', requireUser, async (req, res) => {
  const { status } = reviewBody.parse(req.body);
  const row = await forRequest(req, async (db) =>
    one(
      (
        await db.query(`update public.event_donations set status = $2 where id = $1 returning ${donationColumns}`, [
          req.params.donationId,
          status,
        ])
      ).rows,
      'Only the organizer can review this donation.',
    ),
  );
  res.json(row);
});
