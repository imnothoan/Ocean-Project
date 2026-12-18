import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

// Runs only against the local test database (TEST_DATABASE_URL, rebuilt by global-setup).
// Seed roles: admin = admin, demo = ctv, linh and minh = regular members.
const app = createApp();
const url = '/api/admin/users';
const stamp = Date.now();
// Accounts made here, so locking never touches the seeded members other files sign in with.
const target = { email: `lockme_${stamp}@ocean.local`, password: 'secret1' };
const literal = { email: `literal${stamp}@ocean.local`, password: 'secret1' };
const literalName = `Pct 100%_${stamp}`;
let admin: Record<string, string>, demo: Record<string, string>, linh: Record<string, string>;
let targetId = '';
let targetRefresh = '';

type Row = { id: string; email: string; role: string | null; locked: boolean; display_name: string | null };

beforeAll(async () => {
  const host = new URL(process.env.TEST_DATABASE_URL!).hostname;
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('Admin user tests only run on a local database.');
  admin = await signIn(app, 'admin@ocean.local');
  demo = await signIn(app, 'demo@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
  const made = await request(app).post('/api/auth/signup').send(target).expect(201);
  targetId = made.body.session.user.id;
  targetRefresh = made.body.session.refresh_token;
  const other = await request(app).post('/api/auth/signup').send(literal).expect(201);
  await pool.query(
    `insert into public.ocean_profiles (id, display_name) values ($1, $2)
     on conflict (id) do update set display_name = excluded.display_name`,
    [other.body.session.user.id, literalName],
  );
});
afterAll(() => pool.end());

describe('admin users API', () => {
  it('is only for administrators, not volunteers (ctv) or members', async () => {
    await request(app).get(url).expect(401);
    await request(app).get(url).set(demo).expect(403);
    await request(app).get(url).set(linh).expect(403);
    await request(app).get(`${url}/${ids.linh}`).set(demo).expect(403);
    await request(app).post(`${url}/${ids.linh}/lock`).set(demo).send({ locked: true }).expect(403);
    await request(app).post(`${url}/${ids.linh}/lock`).set(linh).send({ locked: true }).expect(403);
  });

  it('lists accounts with name, email, role and lock state, newest first', async () => {
    const res = await request(app).get(url).set(admin).expect(200);
    const users = res.body.users as Row[];
    expect(users.length).toBeGreaterThan(0);
    expect(users.length).toBeLessThanOrEqual(20);
    const linhRow = users.find(u => u.id === ids.linh) ?? (await request(app).get(url).set(admin).query({ q: 'linh@' })).body.users[0];
    expect(linhRow).toMatchObject({ id: ids.linh, email: 'linh@ocean.local', display_name: 'Linh Trần', locked: false });
    const dates = users.map(u => (u as unknown as { created_at: string }).created_at);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('pages with next_offset', async () => {
    const { rows: [{ n }] } = await pool.query('select count(*)::int as n from auth.users');
    const first = await request(app).get(url).set(admin).expect(200);
    if (n > 20) {
      expect(first.body.next_offset).toBe(20);
      const second = await request(app).get(url).set(admin).query({ offset: 20 }).expect(200);
      const firstIds = new Set((first.body.users as Row[]).map(u => u.id));
      expect((second.body.users as Row[]).some(u => firstIds.has(u.id))).toBe(false);
    } else {
      expect(first.body.next_offset).toBeNull();
      expect(first.body.users).toHaveLength(n);
    }
  });

  it('filters by role and searches name or email', async () => {
    const ctv = (await request(app).get(url).set(admin).query({ role: 'ctv' }).expect(200)).body.users as Row[];
    expect(ctv.map(u => u.id)).toContain(ids.demo);
    expect(ctv.every(u => u.role === 'ctv')).toBe(true);
    const admins = (await request(app).get(url).set(admin).query({ role: 'admin' }).expect(200)).body.users as Row[];
    expect(admins.every(u => u.role === 'admin')).toBe(true);
    const members = (await request(app).get(url).set(admin).query({ role: 'member' }).expect(200)).body.users as Row[];
    expect(members.every(u => u.role !== 'admin' && u.role !== 'ctv')).toBe(true);
    const byName = (await request(app).get(url).set(admin).query({ q: 'minh lê' }).expect(200)).body.users as Row[];
    expect(byName.map(u => u.id)).toEqual([ids.minh]);
    await request(app).get(url).set(admin).query({ role: 'owner' }).expect(400);
    await request(app).get(url).set(admin).query({ q: 'x'.repeat(101) }).expect(400);
  });

  it('treats % and _ in the search as plain characters', async () => {
    const exact = (await request(app).get(url).set(admin).query({ q: `100%_${stamp}` }).expect(200)).body.users as Row[];
    expect(exact.map(u => u.email)).toEqual([literal.email]);
    // As wildcards, '%' and '_' would match every account.
    const { rows: [{ n }] } = await pool.query('select count(*)::int as n from auth.users');
    for (const ch of ['%', '_']) {
      const all: Row[] = [];
      for (let offset: number | null = 0; offset !== null; ) {
        const page: { users: Row[]; next_offset: number | null } = (await request(app).get(url).set(admin).query({ q: ch, offset }).expect(200)).body;
        all.push(...page.users);
        offset = page.next_offset;
      }
      expect(all.length).toBeLessThan(n);
      expect(all.every(u => `${u.email} ${u.display_name ?? ''}`.includes(ch))).toBe(true);
      expect(all.map(u => u.email)).toContain(literal.email);
    }
  });

  it('shows report, application, event and sign-in details', async () => {
    const res = await request(app).get(`${url}/${ids.linh}`).set(admin).expect(200);
    const { rows: [counts] } = await pool.query(
      `select count(*) filter (where status = 'resolved')::int as resolved, count(*) filter (where status = 'rejected')::int as rejected
         from public.reports where owner_id = $1`, [ids.linh]);
    const { rows: [events] } = await pool.query(
      `select count(*)::int as n from public.event_registrations where owner_id = $1 and status in ('pending', 'approved')`, [ids.linh]);
    expect(res.body).toMatchObject({
      id: ids.linh,
      email: 'linh@ocean.local',
      reports_resolved: counts.resolved,
      reports_rejected: counts.rejected,
      events_registered: events.n,
      locked: false,
    });
    expect(res.body.last_sign_in_at).toEqual(expect.any(String));
    await request(app).get(`${url}/00000000-0000-4000-8000-0000000000ff`).set(admin).expect(404);
    await request(app).get(`${url}/not-a-uuid`).set(admin).expect(400);
  });

  it('never locks the caller or another administrator', async () => {
    await request(app).post(`${url}/${ids.admin}/lock`).set(admin).send({ locked: true }).expect(403);
    const { rows: [other] } = await pool.query(
      `insert into auth.users (email, raw_app_meta_data) values ($1, '{"role":"admin"}') returning id`,
      [`admin2_${stamp}@ocean.local`],
    );
    await request(app).post(`${url}/${other.id}/lock`).set(admin).send({ locked: true }).expect(403);
    const { rows } = await pool.query('select banned_until from auth.users where id = any($1)', [[ids.admin, other.id]]);
    expect(rows.every(r => r.banned_until === null)).toBe(true);
  });

  it('validates the lock request', async () => {
    await request(app).post(`${url}/${targetId}/lock`).set(admin).send({}).expect(400);
    await request(app).post(`${url}/${targetId}/lock`).set(admin).send({ locked: 'yes' }).expect(400);
    await request(app).post(`${url}/00000000-0000-4000-8000-0000000000ff/lock`).set(admin).send({ locked: true }).expect(404);
  });

  it('locks an account for 100 years: sign-in and refresh stop working', async () => {
    const res = await request(app).post(`${url}/${targetId}/lock`).set(admin).send({ locked: true }).expect(200);
    expect(res.body).toEqual({ id: targetId, locked: true });
    const { rows: [row] } = await pool.query(
      `select banned_until > now() + interval '99 years' as long_lock from auth.users where id = $1`, [targetId]);
    expect(row.long_lock).toBe(true);
    const login = await request(app).post('/api/auth/login').send(target).expect(400);
    expect(login.body.error.code).toBe('user_banned');
    await request(app).post('/api/auth/refresh').send({ refresh_token: targetRefresh }).expect(401);
    const locked = (await request(app).get(url).set(admin).query({ status: 'locked' }).expect(200)).body.users as Row[];
    expect(locked.map(u => u.id)).toContain(targetId);
    const active = (await request(app).get(url).set(admin).query({ status: 'active', q: target.email }).expect(200)).body.users;
    expect(active).toEqual([]);
  });

  it('unlocks an account so it can sign in again', async () => {
    const res = await request(app).post(`${url}/${targetId}/lock`).set(admin).send({ locked: false }).expect(200);
    expect(res.body).toEqual({ id: targetId, locked: false });
    await request(app).post('/api/auth/login').send(target).expect(200);
    const detail = await request(app).get(`${url}/${targetId}`).set(admin).expect(200);
    expect(detail.body.locked).toBe(false);
  });
});
