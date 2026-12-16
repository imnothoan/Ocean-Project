import { Router } from 'express';
import { forRequest, one } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

export const notificationRoutes = Router();

notificationRoutes.get('/', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, user_id, title, body, report_id, read_at, created_at, kind, priority, pinned from public.notifications
       order by created_at desc limit 50`,
    ),
  );
  res.json(rows);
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
