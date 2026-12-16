import { Router } from 'express';
import { forRequest, one } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

export const notificationRoutes = Router();

notificationRoutes.get('/', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, user_id, title, body, report_id, read_at, created_at, kind, priority, pinned from public.notifications
       where user_id = auth.uid() order by pinned desc, created_at desc, id limit 50`,
    ),
  );
  res.json(rows);
});

notificationRoutes.post('/read-all', requireUser, async (req, res) => {
  await forRequest(req, db => db.query(
    'update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null',
  ));
  res.status(204).end();
});

notificationRoutes.post('/:id/read', requireUser, async (req, res) => {
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.notifications set read_at = coalesce(read_at, now()) where id = $1
           returning id, user_id, title, body, report_id, read_at, created_at, kind, priority, pinned`,
          [req.params.id],
        )
      ).rows,
    ),
  );
  res.json(row);
});
