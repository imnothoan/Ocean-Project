import { baseApp } from '../baseApp.js';
import { notFound, errorHandler } from '../middleware/errors.js';
import { client, url, value } from './client.js';
import { admin } from './admin.js';
import { authRoutes } from './auth.js';
import { catalog, publicObservations } from './catalog.js';
import { community } from './community.js';
import { events } from './events.js';
import { fundraisers } from './fundraisers.js';
import { reports } from './reports.js';
import { files } from './storage.js';
import { species } from './species.js';

export function createHostedApp() {
  const app = baseApp();
  app.get('/api/health', async (_req, res) => {
    value(await client().from('coastal_observations').select('id').limit(1));
    res.json({ service: 'bluecitizen-api', status: 'ok', database: 'up', provider: 'supabase', origin: url });
    // npm run phone checks the connection before Metro shows its QR code.
    // Prepare the map while the user opens Expo Go. A failed read retries on entry.
    void publicObservations().catch(() => {});
  });
  app.use('/api/auth', authRoutes);
  app.use('/api', admin, catalog, community, fundraisers, events, reports, species);
  app.use(files);
  app.use(notFound, errorHandler);
  return app;
}
