import { Router } from 'express';
import { z } from 'zod';
import { forRequest, insertSql, one, rpc, updateSql } from '../../db/request.js';
import { requireOrganizer, requireUser } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/errors.js';

export const eventRoutes = Router();

const eventColumns =
  'id, title, description, event_date, location, latitude, longitude, difficulty, capacity, owner_id, category, duration_minutes, preparation, safety, cover_path, ended_at, pledge_campaign_id';

const eventFields = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000),
  event_date: z.string().datetime({ offset: true }),
  location: z.string().trim().min(1).max(500),
  capacity: z.number().int().min(0),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  difficulty: z.enum(['Easy', 'Moderate', 'Advanced']).nullable(),
  category: z.string().max(80),
  duration_minutes: z.number().int().nullable(),
  preparation: z.array(z.string().max(200)).max(50),
  safety: z.string().max(2000),
  cover_path: z.string().nullable(),
  pledge_campaign_id: z.string().uuid().nullable(),
  ended_at: z.string().datetime({ offset: true }).nullable(),
});

// GET /api/events?scope=upcoming (default) | all
eventRoutes.get('/', async (req, res) => {
  const all = req.query.scope === 'all';
  const { rows } = await forRequest(req, db =>
    db.query(
      `select ${eventColumns} from public.events
       ${all ? '' : 'where ended_at is null and event_date >= now()'}
       order by event_date, id`,
    ),
  );
  res.json(rows);
});

eventRoutes.post('/', requireUser, requireOrganizer, async (req, res) => {
  const body = eventFields.omit({ ended_at: true }).partial({
    description: true, capacity: true, latitude: true, longitude: true, difficulty: true, category: true,
    duration_minutes: true, preparation: true, safety: true, cover_path: true, pledge_campaign_id: true,
  }).parse(req.body);
  const sql = insertSql('public.events', { ...body, owner_id: req.user!.id }, eventColumns);
  const row = await forRequest(req, async db => one((await db.query(sql.text, sql.values)).rows));
  res.status(201).json(row);
});

// Only the organizer can change an event (checked here and by row level security).
eventRoutes.patch('/:id', requireUser, requireOrganizer, async (req, res) => {
  const body = eventFields.partial().parse(req.body);
  const sql = updateSql('public.events', body, `id = $1 and owner_id = auth.uid()`, req.params.id, eventColumns);
  const row = await forRequest(req, async db => one((await db.query(sql.text, sql.values)).rows, 'Only the organizer can edit this event.'));
  res.json(row);
});

// Deleting an event also removes its registrations, check-ins, feedback and recaps.
eventRoutes.delete('/:id', requireUser, requireOrganizer, async (req, res) => {
  await forRequest(req, async db =>
    one((await db.query('delete from public.events where id = $1 and owner_id = auth.uid() returning id', [req.params.id])).rows, 'Only the organizer can delete this event.'),
  );
  res.json({ ok: true });
});

// Registrations the member can see: their own, plus every request for events they organise.
eventRoutes.get('/participant-counts', async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select event_id, participants from public.event_participant_counts()'));
  res.json(rows);
});

// Check-in totals for the events the member organizes.
eventRoutes.get('/checkin-counts', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query('select event_id, checked_in from public.event_checkin_counts()'));
  res.json(rows);
});

eventRoutes.get('/registrations', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, event_id, owner_id, status, participant_name, volunteer_role, created_at
       from public.event_registrations order by created_at desc`,
    ),
  );
  res.json(rows);
});

eventRoutes.post('/:id/registrations', requireUser, async (req, res) => {
  const body = z
    .object({
      participant_name: z.string().trim().min(1).max(120),
      participant_email: z.string().trim().email(),
      phone: z.string().max(40).default(''),
      volunteer_role: z.string().max(80).default('Collect waste'),
    })
    .parse(req.body);
  const result = await forRequest(req, async db => {
    try {
      const sql = insertSql('public.event_registrations', { ...body, event_id: req.params.id, owner_id: req.user!.id }, 'id, event_id, owner_id, status, participant_name, volunteer_role, created_at');
      await db.query('savepoint registration');
      return { status: 201, row: one((await db.query(sql.text, sql.values)).rows) };
    } catch (error) {
      if ((error as { code?: string }).code !== '23505') throw error;
      await db.query('rollback to savepoint registration');
      // Asking twice is fine; the existing request is returned.
      const existing = await db.query(
        `select id, event_id, owner_id, status, participant_name, volunteer_role, created_at
         from public.event_registrations where event_id = $1 and owner_id = auth.uid()`,
        [req.params.id],
      );
      if (!existing.rows[0]) throw new HttpError(409, 'Email này đã đăng ký cho sự kiện.', '23505');
      return { status: 200, row: existing.rows[0] };
    }
  });
  res.status(result.status).json(result.row);
});

eventRoutes.get('/:id/participants', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, participant_name, participant_email, status from public.event_registrations
       where event_id = $1 order by created_at`,
      [req.params.id],
    ),
  );
  res.json(rows);
});

// Organizer approves or declines a request.
eventRoutes.patch('/registrations/:registrationId', requireUser, async (req, res) => {
  const { status } = z.object({ status: z.enum(['approved', 'rejected']) }).parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.event_registrations set status = $2 where id = $1
           returning id, event_id, owner_id, status, participant_name, volunteer_role, created_at`,
          [req.params.registrationId, status],
        )
      ).rows,
    ),
  );
  res.json(row);
});

eventRoutes.get('/checkins', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select id, event_id, created_at from public.event_checkins where user_id = auth.uid()'),
  );
  res.json(rows);
});

eventRoutes.get('/my-impact', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query(`
    select (e.event_date at time zone 'UTC')::date::text as metric_date, latest.total_kg::float8 as total_kg
    from public.event_checkins c
    left join public.events e on e.id = c.event_id and e.event_date <= now()
    left join lateral (
      select total_kg from public.event_recaps
      where event_id = e.id and author_id = e.owner_id and total_kg is not null
      order by created_at desc, id desc limit 1
    ) latest on true
    where c.user_id = auth.uid()
    order by c.id
  `));
  res.json({ count: rows.length, readings: rows.filter(row => row.total_kg != null) });
});

eventRoutes.post('/:id/checkin', requireUser, async (req, res) => {
  const { code } = z.object({ code: z.string().trim().min(1).max(40) }).parse(req.body);
  const rows = await forRequest(req, db => rpc(db, 'check_in_to_event', { target: req.params.id, supplied_code: code }));
  res.json(rows[0] ?? { ok: true });
});

// The organizer reads the code to show volunteers on the day.
eventRoutes.get('/:id/checkin-code', requireUser, async (req, res) => {
  const rows = await forRequest(req, db => rpc<{ get_event_checkin_code: string }>(db, 'get_event_checkin_code', { target: req.params.id }));
  res.json({ code: rows[0]?.get_event_checkin_code ?? null });
});

// Written feedback for the recap page (author name, stars and note).
eventRoutes.get('/:id/feedback', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select user_id, display_name, rating, thoughts, created_at from public.event_feedback_list($1)', [req.params.id]),
  );
  res.json(rows);
});

eventRoutes.put('/:id/feedback', requireUser, async (req, res) => {
  const body = z
    .object({
      rating: z.number().int().min(1).max(5),
      thoughts: z.string().max(2000).default(''),
      enjoyed: z.string().max(200).default(''),
      join_again: z.string().max(40).default(''),
    })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.event_feedback (event_id, user_id, rating, thoughts, enjoyed, join_again)
           values ($1, auth.uid(), $2, $3, $4, $5)
           on conflict (event_id, user_id) do update
             set rating = excluded.rating, thoughts = excluded.thoughts, enjoyed = excluded.enjoyed, join_again = excluded.join_again
           returning *`,
          [req.params.id, body.rating, body.thoughts, body.enjoyed, body.join_again],
        )
      ).rows,
    ),
  );
  res.json(row);
});

// Group chat, newest first by default. ?direction=newest|earlier|later&after_created_at=&after_id=
eventRoutes.get('/:id/messages', requireUser, async (req, res) => {
  const q = z
    .object({
      direction: z.enum(['newest', 'earlier', 'later']).default('later'),
      cursor_created_at: z.string().optional(),
      cursor_id: z.string().uuid().optional(),
      limit: z.coerce.number().int().min(1).max(200).default(200),
    })
    .parse(req.query);
  const ascending = q.direction === 'later';
  const cmp = ascending ? '>' : '<';
  // JSON dates carry milliseconds while Postgres keeps microseconds, so page on the
  // millisecond value; otherwise the cursor row itself comes back as "later".
  const at = `date_trunc('milliseconds', created_at)`;
  const cursor = q.cursor_created_at && q.cursor_id ? `and (${at}, id) ${cmp} ($2::timestamptz, $3::uuid)` : '';
  const params: unknown[] = [req.params.id];
  if (cursor) params.push(q.cursor_created_at, q.cursor_id);
  params.push(q.limit);
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, event_id, user_id, body, created_at, edited_at, deleted_at from public.event_messages
       where event_id = $1 ${cursor}
       order by ${at} ${ascending ? 'asc' : 'desc'}, id ${ascending ? 'asc' : 'desc'}
       limit $${params.length}`,
      params,
    ),
  );
  res.json(rows);
});

eventRoutes.post('/:id/messages', requireUser, async (req, res) => {
  const { body } = z.object({ body: z.string().trim().min(1).max(2000) }).parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.event_messages (event_id, user_id, body) values ($1, auth.uid(), $2)
           returning id, event_id, user_id, body, created_at, edited_at, deleted_at`,
          [req.params.id, body],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

const messageColumns = 'id, event_id, user_id, body, created_at, edited_at, deleted_at';

eventRoutes.patch('/:id/messages/:messageId', requireUser, async (req, res) => {
  const { body } = z.object({ body: z.string().trim().min(1).max(2000) }).parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.event_messages set body = $3, edited_at = now()
           where id = $1 and event_id = $2 and user_id = auth.uid() and deleted_at is null
           returning ${messageColumns}`,
          [req.params.messageId, req.params.id, body],
        )
      ).rows,
    ),
  );
  res.json(row);
});

eventRoutes.delete('/:id/messages/:messageId', requireUser, async (req, res) => {
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `update public.event_messages set body = '-', deleted_at = now()
           where id = $1 and event_id = $2 and user_id = auth.uid() and deleted_at is null
           returning ${messageColumns}`,
          [req.params.messageId, req.params.id],
        )
      ).rows,
    ),
  );
  res.json(row);
});

const recapColumns = 'id, event_id, author_id, body, created_at, total_kg, recyclable_kg, participant_count, restored_area_m2, photo_path, photo_paths';

eventRoutes.get('/recaps', async (req, res) => {
  const { rows } = await forRequest(req, db => db.query(`select ${recapColumns} from public.event_recaps order by created_at desc`));
  res.json(rows);
});

eventRoutes.get('/:id/recaps', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(`select ${recapColumns} from public.event_recaps where event_id = $1 order by created_at desc`, [req.params.id]),
  );
  res.json(rows);
});

eventRoutes.post('/:id/recaps', requireUser, async (req, res) => {
  const body = z
    .object({
      body: z.string().trim().min(3).max(5000),
      total_kg: z.number().min(0).nullable().optional(),
      recyclable_kg: z.number().min(0).nullable().optional(),
      participant_count: z.number().int().min(0).nullable().optional(),
      restored_area_m2: z.number().min(0).nullable().optional(),
      photo_path: z.string().nullable().optional(),
      photo_paths: z.array(z.string()).max(10).optional(),
    })
    .parse(req.body);
  const sql = insertSql('public.event_recaps', { ...body, event_id: req.params.id, author_id: req.user!.id }, recapColumns);
  const row = await forRequest(req, async db => one((await db.query(sql.text, sql.values)).rows));
  res.status(201).json(row);
});

// Shared names and roles of the organizer and approved participants.
eventRoutes.get('/:id/team', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select * from public.event_team_directory(target => $1)
       order by is_organizer desc, display_name, member_id`,
      [req.params.id],
    ),
  );
  res.json(rows);
});

eventRoutes.get('/packing-counts', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select event_id, count(*)::int as packed from public.event_packing_items where owner_id = auth.uid() group by event_id'),
  );
  res.json(Object.fromEntries(rows.map(row => [row.event_id, row.packed])));
});

// Private packing checklist, one row per ticked item.
eventRoutes.get('/:id/packing', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select item_name from public.event_packing_items where owner_id = auth.uid() and event_id = $1', [req.params.id]),
  );
  res.json(rows.map(r => r.item_name));
});

eventRoutes.put('/:id/packing/:item', requireUser, async (req, res) => {
  await forRequest(req, db =>
    db.query(
      `insert into public.event_packing_items (event_id, item_name) values ($1, $2) on conflict do nothing`,
      [req.params.id, req.params.item],
    ),
  );
  res.status(204).end();
});

eventRoutes.delete('/:id/packing/:item', requireUser, async (req, res) => {
  await forRequest(req, db =>
    db.query('delete from public.event_packing_items where owner_id = auth.uid() and event_id = $1 and item_name = $2', [
      req.params.id,
      req.params.item,
    ]),
  );
  res.status(204).end();
});
