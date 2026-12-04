import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { readUser } from './middleware/auth.js';
import { fileRoutes, storageRoutes } from './modules/storage/storage.routes.js';
import { reportRoutes } from './modules/reports/reports.routes.js';
import { notificationRoutes } from './modules/notifications/notifications.routes.js';
import { mapRoutes } from './modules/map/map.routes.js';
import { eventRoutes } from './modules/events/events.routes.js';
import { profileRoutes } from './modules/profiles/profiles.routes.js';
import { communityRoutes } from './modules/community/community.routes.js';
import { learningRoutes } from './modules/learning/learning.routes.js';
import { gamificationRoutes } from './modules/gamification/gamification.routes.js';
import { volunteerRoutes } from './modules/volunteers/volunteers.routes.js';
import { donationRoutes } from './modules/donations/donations.routes.js';
import { impactRoutes } from './modules/impact/impact.routes.js';

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',') }));
  app.use(express.json({ limit: '1mb' }));
  if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/', (_req, res) => res.json({ name: 'Ocean Project API', docs: '/api/health' }));
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api', readUser);
  app.use('/api/storage', storageRoutes);
  app.use('/files', fileRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/map', mapRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/profiles', profileRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api/learning', learningRoutes);
  app.use('/api/gamification', gamificationRoutes);
  app.use('/api/volunteers', volunteerRoutes);
  app.use('/api/donations', donationRoutes);
  app.use('/api/impact', impactRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
