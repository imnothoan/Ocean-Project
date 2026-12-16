import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, png, signIn } from './helpers.js';

const app = createApp();
let demo: Record<string, string>, linh: Record<string, string>, admin: Record<string, string>;
beforeAll(async () => {
  demo = await signIn(app, 'demo@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
  admin = await signIn(app, 'admin@ocean.local');
});
afterAll(() => pool.end());

describe('reports', () => {
  let reportId = '';

  it('creates a report with evidence for the signed-in member', async () => {
    const created = await request(app)
      .post('/api/reports')
      .set(demo)
      .send({ category: 'pollution', title: 'Lưới ma ở Sơn Trà', location: 'Sơn Trà', details: { severity: 'High' }, share_map_pin: true });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ owner_id: ids.demo, status: 'submitted' });
    reportId = created.body.id;
    const path = `${ids.demo}/${reportId}/a.png`;
    await request(app).post(`/api/storage/report-evidence/object?path=${path}`).set(demo).set('Content-Type', 'image/png').send(png).expect(201);
    await request(app)
      .post(`/api/reports/${reportId}/evidence`)
      .set(demo)
      .send({ storage_path: path, content_type: 'image/png', byte_size: png.length })
      .expect(201);
    const list = await request(app).get('/api/reports').set(demo);
    const mine = list.body.find((r: { id: string }) => r.id === reportId);
    expect(mine.report_evidence[0].storage_path).toBe(path);
    expect(mine.report_status_history[0].status).toBe('submitted');
  });

  it('hides it from other members and guests', async () => {
    const other = await request(app).get('/api/reports').set(linh);
    expect(other.body.some((r: { id: string }) => r.id === reportId)).toBe(false);
    await request(app).get('/api/reports').expect(401);
    await request(app).patch(`/api/reports/${reportId}`).set(linh).send({ title: 'Hacked', location: 'Nowhere' }).expect(404);
  });

  it('accepts an owned follow-up photo without text and rejects empty or oversized updates', async () => {
    const url = `/api/reports/${reportId}/followups`;
    const path = `${ids.demo}/${reportId}/after.png`;
    await request(app).post(`/api/storage/report-evidence/object?path=${path}`).set(demo)
      .set('Content-Type', 'image/png').send(png).expect(201);
    const photo = await request(app).post(url).set(demo).send({ evidence_path: path }).expect(201);
    expect(photo.body).toMatchObject({ note: '', evidence_path: path });
    await request(app).post(url).set(demo).send({ note: '   ', evidence_path: null }).expect(400);
    await request(app).post(url).set(demo).send({ note: 'a'.repeat(1001) }).expect(400);
  });

  it('lets the owner edit until review starts', async () => {
    const edited = await request(app).patch(`/api/reports/${reportId}`).set(demo).send({ title: 'Lưới ma lớn', location: 'Sơn Trà' });
    expect(edited.body.title).toBe('Lưới ma lớn');
  });

  it('allows only administrators to review, and notifies the owner', async () => {
    await request(app).post(`/api/reports/${reportId}/review`).set(demo).send({ expected_status: 'submitted', next_status: 'reviewing' }).expect(403);
    await request(app).post(`/api/reports/${reportId}/review`).set(admin).send({ expected_status: 'submitted', next_status: 'reviewing' }).expect(200);
    const stale = await request(app).post(`/api/reports/${reportId}/review`).set(admin).send({ expected_status: 'submitted', next_status: 'reviewing' });
    expect(stale.body.error.message).toBe('Report has already changed. Refresh and retry.');
    await request(app).patch(`/api/reports/${reportId}`).set(demo).send({ title: 'Too late', location: 'Sơn Trà' }).expect(404);
    const all = await request(app).get('/api/reports').set(admin);
    expect(all.body.length).toBeGreaterThanOrEqual(3);
    const inbox = await request(app).get('/api/notifications').set(demo);
    const note = inbox.body.find((n: { report_id: string }) => n.report_id === reportId);
    expect(note).toBeTruthy();
    const read = await request(app).post(`/api/notifications/${note.id}/read`).set(demo);
    expect(read.body.read_at).toBeTruthy();
  });

  it('adds follow-up notes and publishes the approximate pin after resolution', async () => {
    await request(app).post(`/api/reports/${reportId}/followups`).set(demo).send({ note: 'Vẫn còn lưới' }).expect(201);
    await request(app).post(`/api/reports/${reportId}/review`).set(admin).send({ expected_status: 'reviewing', next_status: 'resolved' }).expect(200);
    const history = await request(app).get(`/api/reports/${reportId}/history`).set(demo);
    expect(history.body.map((h: { status: string }) => h.status)).toEqual(['submitted', 'reviewing', 'resolved']);
    const pins = await request(app).get('/api/map/pins');
    expect(pins.status).toBe(200);
    const observations = await request(app).get('/api/map/observations').set('Accept-Encoding', 'identity');
    expect(observations.body.length).toBe(13);
    expect(observations.headers['content-encoding']).toBeUndefined();
    const packed = await request(app).get('/api/map/observations').set('Accept-Encoding', 'gzip')
      .expect('Content-Encoding', 'gzip').expect('Vary', /Accept-Encoding/);
    expect(packed.body).toEqual(observations.body);
  });

  it('keeps old pins visible and marks only the current member’s unread notices, including older pages', async () => {
    const title = 'Inbox batch check';
    await pool.query(
      `insert into public.notifications (user_id, title, body, created_at, pinned, read_at)
       select $1::uuid, $2, i::text, now() - i * interval '1 minute', i = 54,
              case when i = 54 then '2025-01-01 00:00:00+00'::timestamptz end
       from generate_series(1,54) i`, [ids.demo, title],
    );
    await pool.query('insert into public.notifications (user_id, title, body) values ($1, $2, $3)',
      [ids.linh, title, 'other']);
    try {
      const page = await request(app).get('/api/notifications').set(demo).expect(200);
      expect(page.body).toHaveLength(50);
      expect(page.body[0]).toMatchObject({ pinned: true, body: '54' });
      await request(app).post('/api/notifications/read-all').expect(401);
      await request(app).post('/api/notifications/read-all').set(demo).expect(204);
      const readTimes = async () => (await pool.query(
        'select user_id, body, read_at from public.notifications where title = $1 order by id', [title],
      )).rows;
      const rows = await readTimes();
      expect(rows.filter(row => !row.read_at)).toEqual([{ user_id: ids.linh, body: 'other', read_at: null }]);
      expect(rows.find(row => row.body === '54').read_at.toISOString()).toBe('2025-01-01T00:00:00.000Z');
      await request(app).post('/api/notifications/read-all').set(demo).expect(204);
      expect(await readTimes()).toEqual(rows);
    } finally {
      await pool.query('delete from public.notifications where title = $1', [title]);
    }
  });
});
