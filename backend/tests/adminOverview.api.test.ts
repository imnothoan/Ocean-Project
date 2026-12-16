import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signIn } from './helpers.js';

const app = createApp();
let demo: Record<string, string>, admin: Record<string, string>;
beforeAll(async () => {
  demo = await signIn(app, 'demo@ocean.local');
  admin = await signIn(app, 'admin@ocean.local');
});
afterAll(() => pool.end());

describe('admin overview API', () => {
  it('is only for administrators', async () => {
    // requireAdmin answers 403 for a guest as well as for a member.
    await request(app).get('/api/impact/admin-overview').expect(403);
    await request(app).get('/api/impact/admin-overview').set(demo).expect(403);
  });

  it('returns the dashboard figures', async () => {
    const res = await request(app).get('/api/impact/admin-overview').set(admin).expect(200);
    expect(res.body).toMatchObject({
      reports: { today: expect.any(Number), yesterday: expect.any(Number) },
      urgent: { open: expect.any(Number), pending: expect.any(Number) },
      events: { active: expect.any(Number), volunteers: expect.any(Number) },
      waste: { monthKg: expect.any(Number), previousKg: expect.any(Number) },
    });
    expect(res.body.trend.week.days).toHaveLength(7);
    expect(res.body.trend.month.days).toHaveLength(30);
    expect(res.body.region).toBeNull();
  });

  it('filters by city and rejects unknown ones', async () => {
    const res = await request(app).get('/api/impact/admin-overview?city=da-nang').set(admin).expect(200);
    expect(res.body.region).toMatchObject({ id: 'da-nang', name: 'Đà Nẵng' });
    await request(app).get('/api/impact/admin-overview?city=all').set(admin).expect(200);
    await request(app).get('/api/impact/admin-overview?city=atlantis').set(admin).expect(400);
  });
});
