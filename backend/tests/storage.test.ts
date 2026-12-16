import request from 'supertest';
import sharp from 'sharp';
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
  it('scales album cards, keeps the original intact and never treats private buckets as cards', async () => {
    const large = await sharp({ create: {
      width: 1440, height: 1080, channels: 3, background: 'navy',
    } }).png({ compressionLevel: 0 }).toBuffer();
    for (const bucket of ['community-photos', 'event-photos']) {
      const path = ids.demo + '/card.png';
      await request(app).post('/api/storage/' + bucket + '/object?path=' + path).set(demo)
        .set('Content-Type', 'image/png').send(large).expect(201);
      const preview = await request(app).get('/files/' + bucket + '/' + path + '?size=card').expect(200);
      expect(preview.headers['content-type']).toContain('image/webp');
      expect(preview.body.byteLength).toBeLessThan(large.byteLength);
      expect(await sharp(preview.body).metadata()).toMatchObject({ width: 1080, height: 810 });
      const original = await request(app).get('/files/' + bucket + '/' + path).expect(200);
      expect(large.equals(original.body)).toBe(true);
    }
    await request(app).get('/files/profile-photos/' + ids.demo + '/avatar?size=card').expect(403);
    await request(app).get('/files/report-evidence/' + ids.demo + '/card.png?size=card').expect(403);
  });

  it('checks evidence permissions before releasing a listing preview and retains original dimensions', async () => {
    const path = ids.demo + '/tiny-report.png';
    const original = await sharp({ create: { width: 1440, height: 960, channels: 3, background: 'teal' } })
      .png().toBuffer();
    await request(app).post('/api/storage/report-evidence/object?path=' + path).set(demo)
      .set('Content-Type', 'image/png').send(original).expect(201);
    const endpoint = '/api/storage/report-evidence/preview?path=' + path;
    await request(app).get(endpoint).expect(401);
    await request(app).get(endpoint).set(linh).expect(200, { uri: '' });
    const preview = await request(app).get(endpoint).set(demo).expect(200);
    expect(preview.headers['cache-control']).toBe('private, no-store');
    const image = Buffer.from(preview.body.uri.split(',')[1], 'base64');
    expect(await sharp(image).metadata()).toMatchObject({ width: 360, height: 240, format: 'webp' });
    const link = await request(app).post('/api/storage/report-evidence/sign').set(demo)
      .send({ path, expiresIn: 60 }).expect(200);
    const file = await request(app).get(link.body.signedUrl).expect(200);
    expect(original.equals(file.body)).toBe(true);
    await request(app).delete('/api/storage/report-evidence/object').set(demo).send({ paths: [path] }).expect(200);
    await request(app).get(endpoint).set(demo).expect(200, { uri: '' });
  });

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

  it('returns a private, small, immediately usable avatar without modifying the original', async () => {
    const join = await request(app).post('/api/auth/signup').send({
      email: `preview-${Date.now()}@example.invalid`, password: 'preview-test-1',
    }).expect(201);
    const { access_token, user } = join.body.session;
    const auth = { Authorization: 'Bearer ' + access_token };
    const endpoint = '/api/profiles/' + user.id + '/avatar';
    const path = user.id + '/avatar';
    await request(app).get(endpoint).expect(401);
    await request(app).get(endpoint).set(auth).expect(200, { uri: '' });
    const original = await sharp({ create: { width: 1440, height: 960, channels: 4, background: '#146583bf' } })
      .png().toBuffer();
    const saved = await request(app).post('/api/storage/profile-photos/object?path=' + path + '&upsert=true')
      .set(auth).set('Content-Type', 'image/png').send(original).expect(201);
    const read = await request(app).get(endpoint).set(auth).expect('Cache-Control', 'private, no-store').expect(200);
    expect(read.body.uri).toBe(saved.body.avatarUri);
    expect(read.body.uri).toMatch(/^data:image\/webp;base64,/);
    const preview = Buffer.from(read.body.uri.split(',')[1], 'base64');
    expect(await sharp(preview).metadata()).toMatchObject({ width: 256, height: 256, hasAlpha: true });
    expect(preview.length).toBeLessThan(original.length);
    await request(app).get(endpoint).set(linh).expect(200, { uri: '' });
    const link = await request(app).post('/api/storage/profile-photos/sign').set(auth)
      .send({ path, expiresIn: 60 }).expect(200);
    expect((await request(app).get(link.body.signedUrl).expect(200)).body).toEqual(original);
    await request(app).delete('/api/storage/profile-photos/object').set(auth).send({ paths: [path] }).expect(200);
    await request(app).get(endpoint).set(auth).expect(200, { uri: '' });
  });

  it('rejects paths that try to leave the upload folder', async () => {
    const res = await upload(demo, 'community-photos', `${ids.demo}/../../x.png`);
    expect(res.status).toBe(400);
  });
});
