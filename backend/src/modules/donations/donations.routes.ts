import { Router } from 'express';
import { z } from 'zod';
import { forRequest, one } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

/** Pledge campaigns and private pledges. No real payment is taken: a pledge records a commitment. */
export const donationRoutes = Router();

donationRoutes.get('/campaigns', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, name, name_vi, category, goal_usd, description, description_vi, organizer, cover_url, image_key
       from public.fundraising_campaigns order by published_at desc nulls last`,
    ),
  );
  res.json(rows);
});

// ?kind=update|impact
donationRoutes.get('/campaigns/:id/updates', async (req, res) => {
  const { kind } = z.object({ kind: z.enum(['update', 'impact']).default('update') }).parse(req.query);
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, title, body, title_vi, body_vi from public.campaign_updates
       where campaign_id = $1 and kind = $2 order by published_at desc`,
      [req.params.id, kind],
    ),
  );
  res.json(rows);
});

const pledgeColumns = 'id, amount, campaign, campaign_id, donor_name, note, status, created_at';

donationRoutes.get('/pledges', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(`select ${pledgeColumns} from public.donations where donor_id = auth.uid() order by created_at desc`),
  );
  res.json(rows);
});

// The app sends its own id so a retried request does not record the pledge twice.
donationRoutes.post('/pledges', requireUser, async (req, res) => {
  const body = z
    .object({
      id: z.string().uuid().optional(),
      donor_name: z.string().trim().min(1).max(120),
      amount: z.number().positive().max(1_000_000),
      campaign: z.string().trim().min(1).max(200),
      campaign_id: z.string().uuid().optional(),
      note: z.string().max(500).default(''),
    })
    .parse(req.body);
  const result = await forRequest(req, async db => {
    const inserted = await db.query(
      `insert into public.donations (id, donor_id, donor_name, amount, campaign, campaign_id, note, status)
       values (coalesce($1, gen_random_uuid()), auth.uid(), $2, $3, $4, $5, $6, 'pledged')
       on conflict (id) do nothing returning ${pledgeColumns}`,
      [body.id ?? null, body.donor_name, body.amount, body.campaign, body.campaign_id ?? null, body.note],
    );
    if (inserted.rows[0]) return { status: 201, row: inserted.rows[0] };
    const existing = await db.query(`select ${pledgeColumns} from public.donations where id = $1 and donor_id = auth.uid()`, [body.id]);
    return { status: 200, row: one(existing.rows) };
  });
  res.status(result.status).json(result.row);
});
