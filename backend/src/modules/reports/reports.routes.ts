import { Router } from 'express';
import { z } from 'zod';
import { forRequest, one, rpc } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

export const reportRoutes = Router();

const status = z.enum(['submitted', 'reviewing', 'resolved', 'rejected']);
const details = z.record(z.string(), z.string()).optional();

// A member sees their own reports; an administrator sees every report (row level security).
reportRoutes.get('/', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(`
      select r.id, r.owner_id, r.category, r.title, r.location, r.status, r.details, r.share_map_pin, r.created_at,
        coalesce((select json_agg(json_build_object('storage_path', e.storage_path, 'created_at', e.created_at) order by e.created_at)
                  from public.report_evidence e where e.report_id = r.id), '[]') as report_evidence,
        coalesce((select json_agg(json_build_object('status', h.status, 'created_at', h.created_at, 'note', h.note) order by h.created_at)
                  from public.report_status_history h where h.report_id = r.id), '[]') as report_status_history,
        coalesce((select json_agg(json_build_object('note', f.note, 'evidence_path', f.evidence_path, 'created_at', f.created_at) order by f.created_at desc)
                  from public.report_followups f where f.report_id = r.id), '[]') as report_followups
      from public.reports r
      order by r.created_at desc`),
  );
  res.json(rows);
});

reportRoutes.post('/', requireUser, async (req, res) => {
  const body = z
    .object({
      id: z.string().uuid().optional(),
      category: z.enum(['pollution', 'animal', 'recycle']),
      title: z.string().trim().min(3).max(500),
      location: z.string().trim().min(2).max(500),
      details,
      share_map_pin: z.boolean().optional(),
    })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.reports (id, owner_id, category, title, location, details, share_map_pin)
           values (coalesce($1, gen_random_uuid()), auth.uid(), $2, $3, $4, coalesce($5, '{}'::jsonb), coalesce($6, false))
           returning id, owner_id, category, title, location, status, details, share_map_pin, created_at`,
          [body.id ?? null, body.category, body.title, body.location, body.details ?? null, body.share_map_pin ?? null],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

// Owners may edit a report until a reviewer picks it up.
reportRoutes.patch('/:id', requireUser, async (req, res) => {
  const body = z
    .object({ title: z.string().trim().min(3).max(500), location: z.string().trim().min(2).max(500), details })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.reports set title = $2, location = $3, details = coalesce($4, details)
           where id = $1 and owner_id = auth.uid() and status = 'submitted'
           returning id, owner_id, category, title, location, status, details, share_map_pin, created_at`,
          [req.params.id, body.title, body.location, body.details ?? null],
        )
      ).rows,
      'This report can no longer be edited.',
    ),
  );
  res.json(row);
});

reportRoutes.delete('/:id', requireUser, async (req, res) => {
  await forRequest(req, async db =>
    one((await db.query('delete from public.reports where id = $1 and owner_id = auth.uid() returning id', [req.params.id])).rows),
  );
  res.status(204).end();
});

reportRoutes.get('/:id/history', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, report_id, status, note, created_at, actor_id from public.report_status_history
       where report_id = $1 order by created_at`,
      [req.params.id],
    ),
  );
  res.json(rows);
});

reportRoutes.post('/:id/evidence', requireUser, async (req, res) => {
  const body = z
    .object({
      storage_path: z.string().min(1),
      content_type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      byte_size: z.number().int().positive().max(10485760),
    })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.report_evidence (report_id, owner_id, storage_path, content_type, byte_size)
           values ($1, auth.uid(), $2, $3, $4) returning id, storage_path, created_at`,
          [req.params.id, body.storage_path, body.content_type, body.byte_size],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

reportRoutes.post('/:id/followups', requireUser, async (req, res) => {
  // Match the hosted report_followups constraint. A photo can stand on its own.
  const body = z
    .object({
      note: z.string().trim().max(1000).default(''),
      evidence_path: z.string().trim().min(1).nullable().optional(),
    })
    .refine(({ note, evidence_path }) => Boolean(note || evidence_path))
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.report_followups (report_id, note, evidence_path) values ($1, $2, $3)
           returning note, evidence_path, created_at`,
          [req.params.id, body.note, body.evidence_path ?? null],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

// Administrator decision; the SQL function checks the role and the expected status.
reportRoutes.post('/:id/review', requireUser, async (req, res) => {
  const body = z.object({ expected_status: status, next_status: status, reason: z.string().max(200).default('') }).parse(req.body);
  await forRequest(req, db =>
    rpc(db, 'review_report', { target: req.params.id, expected_status: body.expected_status, next_status: body.next_status, reason: body.reason }),
  );
  res.json({ ok: true });
});

// Owner chooses whether a reviewed report appears as an approximate public pin.
reportRoutes.post('/:id/map-pin', requireUser, async (req, res) => {
  const body = z.object({ visible: z.boolean() }).parse(req.body);
  await forRequest(req, db => rpc(db, 'set_my_map_pin', { target: req.params.id, visible: body.visible }));
  res.json({ ok: true });
});
