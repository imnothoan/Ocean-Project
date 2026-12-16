import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
// Private file links carry a temporary credential in the query string.
morgan.token('safe-path', (req) => req.url?.split('?')[0]);

export function baseApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin:
        process.env.CORS_ORIGIN && process.env.CORS_ORIGIN !== '*'
          ? process.env.CORS_ORIGIN.split(',')
          : true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  // Large lists repeat a lot of JSON on the phone's Wi-Fi link. Negotiate
  // compression only for successful reads, leaving auth and file bodies alone.
  app.use(compression({
    threshold: 1024,
    level: 1,
    filter: (req, res) => req.method === 'GET' && res.statusCode === 200 &&
      req.originalUrl.startsWith('/api/') && !req.originalUrl.startsWith('/api/auth/') &&
      res.get('Content-Type')?.startsWith('application/json') === true,
  }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan(':method :safe-path :status :response-time ms'));

  app.get('/', (_req, res) => res.json({ name: 'Ocean Project API', docs: '/api/health' }));
  return app;
}
