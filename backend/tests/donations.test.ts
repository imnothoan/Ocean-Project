import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signIn } from './helpers.js';

const app = createApp();
let demo: Record<string, string>, linh: Record<string, string>;
beforeAll(async () => {
  demo = await signIn(app, 'demo@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
});
afterAll(() => pool.end());

describe('donations and impact', () => {
  it('lists campaigns and their updates', async () => {
    const campaigns = await request(app).get('/api/donations/campaigns');
    expect(campaigns.body.length).toBeGreaterThanOrEqual(1);
    const updates = await request(app).get(`/api/donations/campaigns/${campaigns.body[0].id}/updates`);
    expect(updates.status).toBe(200);
  });

  it('records a private pledge once even when the request is retried', async () => {
    const id = randomUUID();
    const [campaign] = (await request(app).get('/api/donations/campaigns')).body;
    const unknown = { donor_name: 'Demo', amount: 15, campaign: 'Not a campaign' };
    expect((await request(app).post('/api/donations/pledges').set(demo).send(unknown)).body.error.message).toBe('Choose a published campaign first.');
    const pledge = { id, donor_name: 'Demo', amount: 15, campaign: campaign.name, campaign_id: campaign.id, note: 'Cố lên' };
    expect((await request(app).post('/api/donations/pledges').set(demo).send(pledge)).status).toBe(201);
    expect((await request(app).post('/api/donations/pledges').set(demo).send(pledge)).status).toBe(200);
    const mine = await request(app).get('/api/donations/pledges').set(demo);
    expect(mine.body.filter((p: { id: string }) => p.id === id)).toHaveLength(1);
    expect((await request(app).get('/api/donations/pledges').set(linh)).body).toEqual([]);
    await request(app).post('/api/donations/pledges').set(linh).send(pledge).expect(404);
  });

  it('returns measured waste per day including organizer recaps', async () => {
    const res = await request(app).get('/api/impact/waste-by-day');
    expect(res.body.length).toBeGreaterThanOrEqual(29);
    expect(typeof res.body[0].total_kg).toBe('number');
  });
});
