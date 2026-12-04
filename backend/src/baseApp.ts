import express from 'express';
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
  if (process.env.NODE_ENV !== 'test') app.use(morgan(':method :safe-path :status :response-time ms'));

  app.get('/', (_req, res) => res.json({ name: 'Ocean Project API', docs: '/api/health' }));
  return app;
}
