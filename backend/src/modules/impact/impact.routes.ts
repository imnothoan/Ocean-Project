import { Router } from 'express';
import { forRequest } from '../../db/request.js';
import { requireAdmin } from '../../middleware/auth.js';
import { buildAdminOverview, dayKey, shiftDay, type SignupRow, type WasteRecapRow } from './adminOverview.js';
import { cityParam } from './regions.js';

export const impactRoutes = Router();

// Measured waste per day: network weigh-ins plus organizer recaps (view measured_waste_by_day).
impactRoutes.get('/waste-by-day', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select metric_date::text, total_kg, plastic_kg, organic_kg, other_kg from public.measured_waste_by_day order by metric_date'),
  );
  res.json(rows);
});

// Admin dashboard (Q-36). Row level security still decides what each query returns.
impactRoutes.get('/admin-overview', requireAdmin, async (req, res) => {
  const region = cityParam(req.query.city);
  const since = shiftDay(dayKey(new Date()), 70);
  // Events of one place: a map point inside the unit's box, or no map point (matched by name later).
  // With no place every bound is null and the condition is always true.
  const [[s, w], [n, e]] = region?.bounds ?? [[null, null], [null, null]];
  const box = [s, n, w, e];
  const inBox = `($1::float8 is null or e.latitude is null or
                  (e.latitude between $1 and $2 and e.longitude between $3 and $4))`;
  const input = await forRequest(req, async db => ({
    reports: (await db.query(
      'select id, title, category, location, status, details, created_at from public.reports order by created_at desc',
    )).rows,
    events: (await db.query(
      `select id, title, location, latitude, longitude, event_date, ended_at from public.events e
        where ended_at is null and event_date >= now() - interval '1 day' and ${inBox}`, box,
    )).rows,
    counts: (await db.query('select event_id, participants from public.event_participant_counts()')).rows,
    waste: region ? [] : (await db.query(
      'select metric_date::text, total_kg from public.measured_waste_by_day where metric_date >= $1::date', [since],
    )).rows,
    recaps: (await db.query(
      `select r.created_at, r.total_kg,
              json_build_object('title', e.title, 'location', e.location, 'latitude', e.latitude, 'longitude', e.longitude) as event
         from public.event_recaps r join public.events e on e.id = r.event_id
        where ${inBox}
        order by r.created_at desc limit $5`, [...box, region ? 50 : 5],
    )).rows,
    wasteRecaps: region ? (await db.query(
      `select r.event_id, r.total_kg, r.created_at,
              json_build_object('event_date', e.event_date, 'is_example', e.is_example,
                                'location', e.location, 'latitude', e.latitude, 'longitude', e.longitude) as event
         from public.event_recaps r join public.events e on e.id = r.event_id
        where r.total_kg is not null and e.event_date >= $5::date and ${inBox}`, [...box, since],
    )).rows as WasteRecapRow[] : [],
  }));
  // A separate transaction: if the function is missing, the dashboard still loads without sign-ups.
  const signups = await forRequest(req, db =>
    db.query(
      `select a.event_id, a.event_title, a.registrations, a.last_registered_at,
              json_build_object('location', e.location, 'latitude', e.latitude, 'longitude', e.longitude) as place
         from public.admin_registration_activity() a left join public.events e on e.id = a.event_id`,
    ),
  ).then(r => r.rows as SignupRow[], () => []);
  res.json(buildAdminOverview({ ...input, signups, region }));
});
