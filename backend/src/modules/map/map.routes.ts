import { Router } from 'express';
import { forRequest } from '../../db/request.js';

export const mapRoutes = Router();

// Sourced public observations (wildlife sightings, debris surveys...).
mapRoutes.get('/observations', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, kind, title, subtitle, observed_period, latitude, longitude, citation, source_url
       from public.coastal_observations order by observed_period desc, id`,
    ),
  );
  res.json(rows);
});

// Reviewed member reports their authors chose to share as approximate pins.
mapRoutes.get('/pins', async (req, res) => {
  const { rows } = await forRequest(req, db =>
    db.query(
      `select id, category, status, latitude, longitude, observed_on, severity, waste
       from public.published_map_reports order by observed_on desc, id`,
    ),
  );
  res.json(rows);
});
