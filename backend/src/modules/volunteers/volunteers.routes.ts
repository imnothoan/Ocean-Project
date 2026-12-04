import { Router } from 'express';
import { z } from 'zod';
import { forRequest, one, rpc } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';

export const volunteerRoutes = Router();

// The member's own application; administrators see every application.
volunteerRoutes.get('/applications', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select * from public.volunteer_applications order by submitted_at desc'));
  res.json(rows);
});

volunteerRoutes.post('/applications', requireUser, async (req, res) => {
  const body = z
    .object({
      full_name: z.string().trim().min(1).max(120),
      birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      email: z.string().trim().email(),
      phone: z.string().max(40).default(''),
      location: z.string().trim().min(1).max(150),
      motivation: z.string().trim().min(1).max(2000),
      hours: z.string().min(1).max(80),
      terms_accepted: z.literal(true),
    })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.volunteer_applications (full_name, birth_date, email, phone, location, motivation, hours, terms_accepted)
           values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
          [body.full_name, body.birth_date, body.email, body.phone, body.location, body.motivation, body.hours, body.terms_accepted],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

// Administrator decision on a pending application.
volunteerRoutes.patch('/applications/:userId', requireUser, async (req, res) => {
  const { status } = z.object({ status: z.enum(['approved', 'rejected']) }).parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.volunteer_applications set status = $2 where user_id = $1 and status = 'pending' returning user_id, status`,
          [req.params.userId, status],
        )
      ).rows,
      'This application has already been decided.',
    ),
  );
  res.json(row);
});

// Finish a training lesson; lesson 3 is the quiz and needs answers.
volunteerRoutes.post('/training', requireUser, async (req, res) => {
  const body = z.object({ lesson: z.number().int().min(1).max(10), answers: z.array(z.number().int()).max(20).optional() }).parse(req.body);
  const rows = await forRequest(req, db =>
    rpc<{ advance_volunteer_training: number }>(db, 'advance_volunteer_training', body.answers ? body : { lesson: body.lesson }),
  );
  res.json({ result: rows[0]?.advance_volunteer_training ?? null });
});
