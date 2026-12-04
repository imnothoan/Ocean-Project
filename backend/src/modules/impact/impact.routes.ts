import { Router } from 'express';
import { forRequest } from '../../db/request.js';

export const impactRoutes = Router();

// Measured waste per day: network weigh-ins plus organizer recaps (view measured_waste_by_day).
impactRoutes.get('/waste-by-day', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query('select metric_date::text, total_kg, plastic_kg, organic_kg, other_kg from public.measured_waste_by_day order by metric_date'),
  );
  res.json(rows);
});
