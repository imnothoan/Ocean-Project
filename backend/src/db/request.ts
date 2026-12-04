import type { Request } from 'express';
import { HttpError } from '../middleware/errors.js';
import { asUser, type Queryable } from './pool.js';

/** Run queries as whoever sent the request; row level security applies. */
export function forRequest<T>(req: Request, work: (db: Queryable) => Promise<T>) {
  return asUser(req.user ? { id: req.user.id, role: req.user.role } : null, work);
}

/** First row, or 404 when the member cannot see / change the row. */
export function one<T>(rows: T[], message = 'Not found'): T {
  if (!rows[0]) throw new HttpError(404, message, 'PGRST116');
  return rows[0];
}

/** Call a SQL function with named arguments, e.g. rpc(db, 'review_report', { target }) */
export async function rpc<T = unknown>(db: Queryable, name: string, args: Record<string, unknown> = {}) {
  const keys = Object.keys(args);
  if (!/^[a-z_]+$/.test(name) || keys.some(k => !/^[a-z_]+$/.test(k))) throw new Error('Invalid function call');
  const list = keys.map((k, i) => `${k} => $${i + 1}`).join(', ');
  const { rows } = await db.query(`select * from public.${name}(${list})`, keys.map(k => args[k]));
  return rows as T[];
}
