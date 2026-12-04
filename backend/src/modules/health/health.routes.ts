import { Router } from 'express';
import { query } from '../../db/pool.js';

export const healthRoutes = Router();

healthRoutes.get('/', async (_req, res) => {
  const { rows } = await query<{ now: string }>('select now()::text as now');
  res.json({ service: 'bluecitizen-api', status: 'ok', database: 'up', provider: 'postgres', time: rows[0].now });
});
