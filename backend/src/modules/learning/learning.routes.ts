import { Router } from 'express';
import { z } from 'zod';
import { forRequest, rpc } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

export const learningRoutes = Router();

// Sourced field guides (waste sorting, species, green living tips). ?kind=waste|species|tips
learningRoutes.get('/guides', async (req, res) => {
  const { kind } = z.object({ kind: z.enum(['waste', 'species', 'tips']).optional() }).parse(req.query);
  const { rows } = await forRequest(req, db =>
    db.query(
      `select kind, slug, title, categories, summary, detail, frame_id, source_name, source_url, title_vi, summary_vi, detail_vi
       from public.field_guides where $1::text is null or kind = $1 order by sort_order, slug`,
      [kind ?? null],
    ),
  );
  res.json(rows);
});

learningRoutes.get('/saved', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select frame_id from public.saved_guides where user_id = auth.uid()'));
  res.json(rows.map(r => String(r.frame_id)));
});

learningRoutes.put('/saved/:frameId', requireUser, async (req, res) => {
  await forRequest(req, db => db.query('insert into public.saved_guides (frame_id) values ($1) on conflict do nothing', [req.params.frameId]));
  res.status(204).end();
});

learningRoutes.delete('/saved/:frameId', requireUser, async (req, res) => {
  await forRequest(req, db => db.query('delete from public.saved_guides where user_id = auth.uid() and frame_id = $1', [req.params.frameId]));
  res.status(204).end();
});

learningRoutes.get('/progress', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select activity, completed_at from public.learning_progress where user_id = auth.uid()'),
  );
  res.json(rows);
});

// Completing a guide or the sorting quiz earns points once (checked in SQL).
learningRoutes.post('/green-guide/complete', requireUser, async (req, res) => {
  await forRequest(req, db => rpc(db, 'complete_green_guide'));
  res.json({ ok: true });
});

learningRoutes.post('/sorting-quiz', requireUser, async (req, res) => {
  const { answer } = z.object({ answer: z.string().min(1).max(40) }).parse(req.body);
  await forRequest(req, db => rpc(db, 'complete_sorting_quiz', { answer }));
  res.json({ ok: true });
});
