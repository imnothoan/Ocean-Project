import { afterAll, describe, expect, it } from 'vitest';
import { asUser, pool } from '../src/db/pool.js';

const demo = { id: '00000000-0000-4000-8000-000000000002' };
const linh = { id: '00000000-0000-4000-8000-000000000003' };

afterAll(() => pool.end());

describe('database as a member', () => {
  it('lets guests read published events but not reports', async () => {
    const events = await asUser(null, db => db.query('select id from public.events'));
    expect(events.rowCount).toBeGreaterThanOrEqual(4);
    const reports = await asUser(null, db => db.query('select id from public.reports').then(r => r.rowCount, () => 0));
    expect(reports).toBe(0);
  });

  it('keeps each member to their own reports', async () => {
    const own = await asUser(demo, db => db.query('select owner_id from public.reports'));
    expect(own.rowCount).toBeGreaterThanOrEqual(2);
    expect(own.rows.every(r => r.owner_id === demo.id)).toBe(true);
    const other = await asUser(linh, db => db.query('select id from public.reports'));
    expect(other.rowCount).toBe(0);
  });

  it('reads the signed-in member through auth.uid()', async () => {
    const { rows } = await asUser(demo, db => db.query('select auth.uid() as uid'));
    expect(rows[0].uid).toBe(demo.id);
  });
});
