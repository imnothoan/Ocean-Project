import { Router } from 'express';
import { z } from 'zod';
import { forRequest, rpc } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

/** Points, XP history, badges, leaderboard and class rewards. All rules live in SQL functions. */
export const gamificationRoutes = Router();

gamificationRoutes.get('/points', requireUser, async (req, res) => {
  const rows = await forRequest(req, db => rpc<{ ocean_points: number }>(db, 'ocean_points'));
  res.json({ points: Number(rows[0]?.ocean_points) || 0 });
});

gamificationRoutes.get('/xp', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select * from public.my_xp_activity() order by id'));
  res.json(rows);
});

gamificationRoutes.get('/badges', requireUser, async (req, res) => {
  const { zone } = z.object({ zone: z.string().max(64).default('UTC') }).parse(req.query);
  const rows = await forRequest(req, db => rpc<{ ocean_badge_metrics: unknown }>(db, 'ocean_badge_metrics', { zone_name: zone }));
  res.json(rows[0]?.ocean_badge_metrics ?? null);
});

// ?period=week|month|all
gamificationRoutes.get('/leaderboard', requireUser, async (req, res) => {
  const { period } = z.object({ period: z.string().max(20).default('week') }).parse(req.query);
  const rows = await forRequest(req, db => rpc(db, 'community_standings', { period }));
  res.json(rows);
});

gamificationRoutes.get('/claims', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select id, cost, claimed_at from public.reward_claims where user_id = auth.uid()'));
  res.json(rows);
});

gamificationRoutes.post('/rewards/redeem', requireUser, async (req, res) => {
  const rows = await forRequest(req, db => rpc<{ redeem_class_reward: string }>(db, 'redeem_class_reward'));
  res.json({ code: rows[0]?.redeem_class_reward });
});
