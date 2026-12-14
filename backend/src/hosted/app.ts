import { baseApp } from '../baseApp.js';
import { notFound, errorHandler } from '../middleware/errors.js';
import { client, url, value } from './client.js';
import { authRoutes } from './auth.js';
import { catalog } from './catalog.js';
import { community } from './community.js';
import { events } from './events.js';
import { reports } from './reports.js';
import { files } from './storage.js';
import { species } from './species.js';

export function createHostedApp() {
  const app = baseApp();
  app.get('/api/health', async (_req, res) => {
    value(await client().from('coastal_observations').select('id').limit(1));
    res.json({ service: 'bluecitizen-api', status: 'ok', database: 'up', provider: 'supabase', origin: url });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api', catalog, community, events, reports, species);
  app.use(files);
  app.use(notFound, errorHandler);
  return app;
}
