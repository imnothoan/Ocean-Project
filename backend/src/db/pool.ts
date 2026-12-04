import pg from 'pg';
import { env } from '../config/env.js';

// Return numeric and bigint columns as JS numbers, as the Supabase client did.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, value => Number(value));
pg.types.setTypeParser(pg.types.builtins.INT8, value => Number(value));
// Calendar dates stay 'YYYY-MM-DD' strings; turning them into Date objects would shift them by time zone.
pg.types.setTypeParser(pg.types.builtins.DATE, value => value);

export const pool = new pg.Pool({ connectionString: env.databaseUrl, max: 10 });

export type Queryable = Pick<pg.PoolClient, 'query'>;

/** Run queries as the database owner (no row level security). */
export function query<T extends pg.QueryResultRow = any>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params);
}

export type DbUser = { id: string; role?: string | null };

/**
 * Run `work` in one transaction as the signed-in member (or as a guest when
 * user is null). Row level security policies and SQL functions read the member
 * through auth.uid() and auth.jwt(), exactly as they did on Supabase.
 */
export async function asUser<T>(user: DbUser | null, work: (db: Queryable) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const claims = user
      ? { sub: user.id, role: 'authenticated', app_metadata: user.role ? { role: user.role } : {} }
      : { role: 'anon' };
    await client.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [
      JSON.stringify(claims),
      claims.role,
    ]);
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
