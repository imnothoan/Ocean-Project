import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

// Runs only against the local test database (TEST_DATABASE_URL, rebuilt by global-setup).
// Seed roles: admin = admin, demo = ctv, linh and minh = regular members.
const app = createApp();
const url = '/api/admin/announcements';
let demo: Record<string, string>, admin: Record<string, string>, linh: Record<string, string>;

async function announcementRows(title: string, kind = 'announcement') {
  const { rows } = await pool.query(
    'select user_id, priority, pinned from public.notifications where kind = $2 and title = $1',
    [title, kind],
  );
  return rows as { user_id: string; priority: string; pinned: boolean }[];
}

// Other test files may sign up members first, so the audience is read from the database.
async function regularMembers() {
  const { rows } = await pool.query(
    "select id from auth.users where coalesce(raw_app_meta_data->>'role', '') not in ('admin', 'ctv') order by id",
  );
  return rows.map(r => r.id as string);
}

beforeAll(async () => {
  const host = new URL(process.env.TEST_DATABASE_URL!).hostname;
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('Announcement tests only run on a local database.');
  demo = await signIn(app, 'demo@ocean.local');
  admin = await signIn(app, 'admin@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
});
afterAll(() => pool.end());

describe('admin announcements API', () => {
  const input = { title: 'Beach cleanup Sunday', body: 'Join us at 7am on My Khe beach.', pinned: true };

  it('is only for administrators', async () => {
    await request(app).post(url).send(input).expect(401);
    await request(app).post(url).set(demo).send(input).expect(403);
    await request(app).post(url).set(linh).send(input).expect(403);
  });

  it('validates title and message length', async () => {
    await request(app).post(url).set(admin).send({ ...input, title: 'x'.repeat(61) }).expect(400);
    await request(app).post(url).set(admin).send({ ...input, body: 'x'.repeat(201) }).expect(400);
    await request(app).post(url).set(admin).send({ ...input, title: '   ' }).expect(400);
    await request(app).post(url).set(admin).send({ ...input, kind: 'system' }).expect(400);
  });

  it('sends one notification to each regular member only', async () => {
    const res = await request(app).post(url).set(admin).send(input).expect(200);
    const members = await regularMembers();
    expect(members).toEqual(expect.arrayContaining([ids.linh, ids.minh]));
    expect(members).not.toContain(ids.admin);
    expect(members).not.toContain(ids.demo);
    expect(res.body).toEqual({ recipients: members.length, sent_at: expect.any(String) });
    const rows = await announcementRows(input.title);
    expect(rows.map(r => r.user_id).sort()).toEqual([...members].sort());
    const { rows: [column] } = await pool.query(
      "select column_default from information_schema.columns where table_schema = 'public' and table_name = 'notifications' and column_name = 'priority'",
    );
    expect(rows.every(r => column.column_default.startsWith(`'${r.priority}'`) && r.pinned)).toBe(true);
    // The member sees it in their own inbox.
    const inbox = await request(app).get('/api/notifications').set(linh).expect(200);
    expect(inbox.body.some((n: { kind: string; title: string }) => n.kind === 'announcement' && n.title === input.title)).toBe(true);
  });

  it('refuses the same announcement twice within a minute', async () => {
    const res = await request(app).post(url).set(admin).send(input).expect(409);
    expect(res.body.error.code).toBe('23505');
    expect(await announcementRows(input.title)).toHaveLength((await regularMembers()).length);
  });

  it('sends the recruiting template with kind recruit', async () => {
    const recruit = {
      title: 'OceanRescue is recruiting!',
      body: 'Join our journey to protect the ocean and make a difference.',
      pinned: true,
      kind: 'recruit',
    };
    const res = await request(app).post(url).set(admin).send(recruit).expect(200);
    const members = (await regularMembers()).length;
    expect(res.body.recipients).toBe(members);
    expect(await announcementRows(recruit.title, 'recruit')).toHaveLength(members);
    expect(await announcementRows(recruit.title, 'announcement')).toHaveLength(0);
  });

  it('skips banned and deleted accounts when auth.users has those columns', async () => {
    // Supabase's auth.users has banned_until and deleted_at. The local database gains banned_until
    // from 20261219010000_admin_user_management.sql; any missing column is added only inside this transaction.
    // Counted before the transaction: its ALTER TABLE locks auth.users for other connections.
    const all = (await regularMembers()).length;
    const client = await pool.connect();
    const count = async () => {
      const { rows } = await client.query('select count(*)::integer as n from private.announcement_audience()');
      return rows[0].n as number;
    };
    try {
      await client.query('begin');
      await client.query('alter table auth.users add column if not exists banned_until timestamptz, add column if not exists deleted_at timestamptz');
      expect(await count()).toBe(all);
      await client.query("update auth.users set banned_until = now() + interval '1 day' where id = $1", [ids.linh]);
      expect(await count()).toBe(all - 1);
      await client.query("update auth.users set banned_until = now() - interval '1 day' where id = $1", [ids.linh]);
      await client.query('update auth.users set deleted_at = now() where id = $1', [ids.minh]);
      expect(await count()).toBe(all - 1);
    } finally {
      await client.query('rollback');
      client.release();
    }
  });
});
