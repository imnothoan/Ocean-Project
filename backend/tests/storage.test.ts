import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, png, signIn } from './helpers.js';

const app = createApp();
let demo: Record<string, string>;
let linh: Record<string, string>;
beforeAll(async () => {
  demo = await signIn(app, 'demo@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
});
afterAll(() => pool.end());

const upload = (headers: Record<string, string>, bucket: string, path: string, type = 'image/png', extra = '') =>
  request(app).post(`/api/storage/${bucket}/object?path=${encodeURIComponent(path)}${extra}`).set(headers).set('Content-Type', type).send(png);

describe('storage', () => {
  it('stores a public photo in the member folder and serves it', async () => {
    const path = `${ids.demo}/post/a.png`;
    await upload(demo, 'community-photos', path).expect(201);
    const file = await request(app).get(`/files/community-photos/${path}`);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toContain('image/png');
  });

  it("refuses to write into someone else's folder", async () => {
    const res = await upload(demo, 'community-photos', `${ids.linh}/post/b.png`);
    expect(res.status).toBe(403);
  });

  it('refuses files that are not images', async () => {
    const res = await upload(demo, 'community-photos', `${ids.demo}/x.txt`, 'text/plain');
    expect(res.status).toBe(415);
  });

  it('requires a signed avatar link and denies unrelated members', async () => {
    const path = `${ids.demo}/avatar`;
    await upload(demo, 'profile-photos', path, 'image/png', '&upsert=true').expect(201);
    await upload(demo, 'profile-photos', path, 'image/png', '&upsert=true').expect(201);
    await request(app).get(`/files/profile-photos/${path}`).expect(403);
    // The event suite can approve seeded users as teammates. An unrelated
    // account keeps this privacy check independent of test execution order.
    const signup = await request(app).post('/api/auth/signup')
      .send({ email: `avatar-${Date.now()}@example.invalid`, password: 'test-avatar-1' }).expect(201);
    const other = await request(app).post('/api/storage/profile-photos/sign')
      .set('Authorization', 'Bearer ' + signup.body.session.access_token).send({ path, expiresIn: 60 });
    expect(other.status).toBe(400);
    const own = await request(app).post('/api/storage/profile-photos/sign').set(demo).send({ path, expiresIn: 60 });
    await request(app).get(own.body.signedUrl).expect(200);
    const listed = await request(app).get(`/api/storage/profile-photos/list?prefix=${ids.demo}&search=avatar`).set(demo);
    expect(listed.body.map((f: { name: string }) => f.name)).toEqual(['avatar']);
  });

  it('removes only files the member owns', async () => {
    const path = `${ids.demo}/post/c.png`;
    await upload(demo, 'community-photos', path).expect(201);
    const theirs = await request(app).delete('/api/storage/community-photos/object').set(linh).send({ paths: [path] });
    expect(theirs.body).toEqual([]);
    const mine = await request(app).delete('/api/storage/community-photos/object').set(demo).send({ paths: [path] });
    expect(mine.body).toEqual([{ name: path }]);
    await request(app).get(`/files/community-photos/${path}`).expect(404);
  });

  it('rejects paths that try to leave the upload folder', async () => {
    const res = await upload(demo, 'community-photos', `${ids.demo}/../../x.png`);
    expect(res.status).toBe(400);
  });
});
