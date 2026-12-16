// The LAN API uses the project's publishable key plus the caller's Supabase session.
// Every database and Storage action is evaluated by the hosted project's own policies.
import { createClient } from '@supabase/supabase-js';
import type { Request, RequestHandler } from 'express';
import { HttpError } from '../middleware/errors.js';

const project = 'https://eennwumflulpfhcfzupe.supabase.co';
export const url = (process.env.SUPABASE_URL || project).replace(/\/+$/, '');
const key =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  (url === project ? 'sb_publishable_9FXGr60lua0RY2HtfJ5aEg_NoQwiMy7' : '');
if (!key || key.startsWith('sb_secret_'))
  throw new Error('Supply the publishable or anon key for this Supabase project.');
if (!key.startsWith('sb_publishable_')) {
  let role;
  try {
    role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role;
  } catch {
    /* invalid key */
  }
  if (role !== 'anon') throw new Error('SUPABASE_PUBLISHABLE_KEY must be a public project key.');
}

export function tokenOf(req: Request) {
  return req.get('Authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
}
// Same private object route as storage.download(), retaining the ETag
// and conditional response so large photos needn't cross the WAN again.
export function downloadPrivate(
  req: Request, bucket: 'profile-photos' | 'report-evidence', path: string, etag?: string,
) {
  const object = path.split('/').map(encodeURIComponent).join('/');
  return fetch(url + '/storage/v1/object/' + bucket + '/' + object, {
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + tokenOf(req),
      ...(etag && { 'If-None-Match': etag }),
    },
    signal: AbortSignal.timeout(20000),
  });
}
export function client(token?: string) {
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: token ? { Authorization: 'Bearer ' + token } : {} },
  });
}
export type Client = ReturnType<typeof client>;
export function value<T>(response: {
  data: T;
  error: { message: string; code?: string; status?: number } | null;
  status?: number;
}) {
  if (response.error) {
    const error = response.error;
    const status = response.status || error.status || 502;
    const code =
      status === 401 && ['PGRST301', 'PGRST303', 'bad_jwt'].includes(error.code ?? '')
        ? 'session_expired'
        : error.code;
    throw new HttpError(status >= 400 ? status : 502, error.message, code);
  }
  return response.data;
}
export function fields(body: Record<string, unknown> | undefined, names: string) {
  return Object.fromEntries(
    names
      .split(' ')
      .filter((k) => Object.hasOwn(body || {}, k))
      .map((k) => [k, body![k]]),
  );
}
type Action = (db: Client, req: Request, uid: string) => Promise<unknown>;

// A single tab can open several member routes together. Some Supabase
// projects validate each token over the network. Only share that *in-flight*
// check for the exact same token. Never cache an authorization decision.
const checking = new Map<string, Promise<string>>();
async function subject(db: Client, token: string) {
  const pending = checking.get(token);
  if (pending) return pending;
  const check = db.auth.getClaims(token).then(({ data, error }) => {
    if (error || !data?.claims.sub) throw new HttpError(401, 'Sign in again.', 'session_expired');
    return data.claims.sub;
  });
  checking.set(token, check);
  try {
    return await check;
  } finally {
    checking.delete(token);
  }
}

// Authorization for each write is enforced again upstream under this same token.
export function route(
  action: Action,
  mode: 'public' | 'member' | 'optional' = 'member',
  status = 200,
): RequestHandler {
  return async (req, res) => {
    const token = tokenOf(req);
    const db = client(token);
    let uid = '';
    if (mode !== 'public' && (token || mode === 'member')) {
      if (!token) throw new HttpError(401, 'Sign in to continue.', 'not_signed_in');
      uid = await subject(db, token);
    }
    const data = await action(db, req, uid);
    if (status === 204) res.status(204).end();
    else res.status(status).json(data ?? null);
  };
}
export async function authCall(path: string, method: string, body?: unknown, token?: string) {
  const response = await fetch(url + '/auth/v1/' + path, {
    method,
    headers: { apikey: key, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || key) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data?.error_code || data?.code;
    const expired =
      path === 'token?grant_type=refresh_token' &&
      ['refresh_token_not_found', 'refresh_token_already_used', 'invalid_grant'].includes(code);
    throw new HttpError(
      expired ? 401 : response.status,
      data?.msg || data?.message || 'Authentication failed.',
      code,
    );
  }
  return data;
}
// PostgREST normally caps a response at 1,000 rows. Walk ordered pages for collections
// whose length powers map counts, contribution totals or XP history.
export async function allPages<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null; status: number }>,
) {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const chunk = value(await page(offset, offset + 499)) ?? [];
    rows.push(...chunk);
    if (chunk.length < 500) return rows;
  }
}
