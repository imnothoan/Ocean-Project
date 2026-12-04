import { Router } from 'express';
import { z } from 'zod';
import { forRequest } from '../../db/request.js';

export const profileRoutes = Router();

const uuidList = z
  .string()
  .default('')
  .transform(s => s.split(',').filter(Boolean))
  .pipe(z.array(z.string().uuid()).max(500));

// Public member names; GET /api/profiles?ids=a,b
profileRoutes.get('/', async (req, res) => {
  const ids = uuidList.parse(req.query.ids);
  if (!ids.length) return void res.json([]);
  const { rows } = await forRequest(req, db =>
    db.query('select id, display_name, handle, bio, location, interests from public.ocean_profiles where id = any($1)', [ids]),
  );
  res.json(rows);
});
