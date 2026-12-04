import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, _res, next) => next(new HttpError(404, 'Not found'));

// Postgres error codes the app already understands (for example 23505 on retried pledges).
const pgStatus: Record<string, number> = {
  '23505': 409,
  '23503': 400,
  '23514': 400,
  '22P02': 400,
  '42501': 403,
  P0001: 400,
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: { message: 'Invalid request', code: 'validation', details: error.issues } });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { message: error.message, code: error.code } });
    return;
  }
  const code = typeof error?.code === 'string' ? error.code : undefined;
  if (code && pgStatus[code]) {
    res.status(pgStatus[code]).json({ error: { message: error.message, code } });
    return;
  }
  if (error?.type === 'entity.too.large' || error?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: { message: 'File is too large', code: 'too_large' } });
    return;
  }
  console.error(error);
  res.status(500).json({ error: { message: 'Internal server error' } });
};
