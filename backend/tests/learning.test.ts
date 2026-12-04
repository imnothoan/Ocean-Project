import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

const app = createApp();
let minh: Record<string, string>, admin: Record<string, string>;
beforeAll(async () => {
  minh = await signIn(app, 'minh@ocean.local');
  admin = await signIn(app, 'admin@ocean.local');
});
afterAll(() => pool.end());

describe('learning and gamification', () => {
  it('lists the sixteen field guides and filters by kind', async () => {
    const all = await request(app).get('/api/learning/guides');
    expect(all.body).toHaveLength(16);
    const species = await request(app).get('/api/learning/guides?kind=species');
    expect(species.body.every((g: { kind: string }) => g.kind === 'species')).toBe(true);
  });

  it('saves guides per member', async () => {
    await request(app).put('/api/learning/saved/269:124').set(minh).expect(204);
    await request(app).put('/api/learning/saved/269:124').set(minh).expect(204);
    expect((await request(app).get('/api/learning/saved').set(minh)).body).toEqual(['269:124']);
    await request(app).delete('/api/learning/saved/269:124').set(minh).expect(204);
  });

  it('awards learning points once and shows them in XP and points', async () => {
    const before = (await request(app).get('/api/gamification/points').set(minh)).body.points;
    await request(app).post('/api/learning/sorting-quiz').set(minh).send({ answer: 'trash' }).expect(400);
    await request(app).post('/api/learning/sorting-quiz').set(minh).send({ answer: 'recycling' }).expect(200);
    await request(app).post('/api/learning/green-guide/complete').set(minh).expect(200);
    const after = (await request(app).get('/api/gamification/points').set(minh)).body.points;
    expect(after).toBeGreaterThan(before);
    const progress = await request(app).get('/api/learning/progress').set(minh);
    expect(progress.body.map((p: { activity: string }) => p.activity).sort()).toEqual(['green-guide', 'pet-bottle']);
    const xp = await request(app).get('/api/gamification/xp').set(minh);
    expect(xp.body.length).toBeGreaterThanOrEqual(2);
  });

  it('reports badges, the leaderboard and refuses rewards without enough points', async () => {
    const badges = await request(app).get('/api/gamification/badges?zone=Asia/Ho_Chi_Minh').set(minh);
    expect(badges.status).toBe(200);
    const board = await request(app).get('/api/gamification/leaderboard?period=week').set(minh);
    expect(board.status).toBe(200);
    const reward = await request(app).post('/api/gamification/rewards/redeem').set(minh);
    expect(reward.body.error.message).toBe('At least 300 points are required.');
    expect((await request(app).get('/api/gamification/claims').set(minh)).body).toEqual([]);
  });

  it('takes a volunteer application after three resolved reports, decided by administrators', async () => {
    const apply = () =>
      request(app)
        .post('/api/volunteers/applications')
        .set(minh)
        .send({ full_name: 'Minh Lê', birth_date: '2000-01-01', email: 'minh@ocean.local', location: 'Đà Nẵng', motivation: 'Yêu biển', hours: '2-4 hours', terms_accepted: true });
    await apply().expect(403);
    for (let i = 0; i < 3; i++) {
      const report = await request(app).post('/api/reports').set(minh).send({ category: 'pollution', title: `Rác ${i}`, location: 'Mỹ Khê' });
      for (const [from, to] of [['submitted', 'reviewing'], ['reviewing', 'resolved']])
        await request(app).post(`/api/reports/${report.body.id}/review`).set(admin).send({ expected_status: from, next_status: to }).expect(200);
    }
    const applied = await apply();
    expect(applied.status).toBe(201);
    await request(app).patch(`/api/volunteers/applications/${ids.minh}`).set(minh).send({ status: 'approved' }).expect(404);
    const queue = await request(app).get('/api/volunteers/applications').set(admin);
    expect(queue.body.some((a: { user_id: string }) => a.user_id === ids.minh)).toBe(true);
    await request(app).patch(`/api/volunteers/applications/${ids.minh}`).set(admin).send({ status: 'approved' }).expect(200);
    const lesson = await request(app).post('/api/volunteers/training').set(minh).send({ lesson: 1 });
    expect(lesson.status).toBe(200);
  });
});
