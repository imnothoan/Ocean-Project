import request from 'supertest';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';

const app = createApp();
const email = `member${Date.now()}@ocean.local`;
afterAll(() => pool.end());

describe('auth', () => {
  let refreshToken = '';

  it('signs up and starts a session right away', async () => {
    const res = await request(app).post('/api/auth/signup').send({ email: email.toUpperCase(), password: 'secret1' });
    expect(res.status).toBe(201);
    expect(res.body.session.user.email).toBe(email);
    expect(res.body.session.access_token).toBeTruthy();
    refreshToken = res.body.session.refresh_token;
  });

  it('rejects a second account with the same email', async () => {
    const res = await request(app).post('/api/auth/signup').send({ email, password: 'secret1' });
    expect(res.status).toBe(409);
  });

  it('signs in, reads /me and rejects a wrong password', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email, password: 'nope' });
    expect(bad.status).toBe(400);
    const ok = await request(app).post('/api/auth/login').send({ email, password: 'secret1' });
    expect(ok.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ok.body.session.access_token}`);
    expect(me.body.user.email).toBe(email);
  });

  it('rotates refresh tokens', async () => {
    const first = await request(app).post('/api/auth/refresh').send({ refresh_token: refreshToken });
    expect(first.status).toBe(200);
    const reused = await request(app).post('/api/auth/refresh').send({ refresh_token: refreshToken });
    expect(reused.status).toBe(401);
  });

  it('marks the seeded administrator', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@ocean.local', password: 'Ocean@123' });
    expect(res.body.session.user.app_metadata.role).toBe('admin');
  });

  it('resets a forgotten password with the code from the server console', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    await request(app).post('/api/auth/recover').send({ email }).expect(200);
    const code = String(log.mock.calls.flat().join(' ')).match(/: (\d{6})/)?.[1];
    log.mockRestore();
    expect(code).toBeTruthy();
    const wrong = await request(app).post('/api/auth/recover/verify').send({ email, token: '000000' === code ? '111111' : '000000' });
    expect(wrong.status).toBe(403);
    const verified = await request(app).post('/api/auth/recover/verify').send({ email, token: code });
    expect(verified.status).toBe(200);
    await request(app)
      .post('/api/auth/password')
      .set('Authorization', `Bearer ${verified.body.recovery_token}`)
      .send({ password: 'newsecret' })
      .expect(200);
    const login = await request(app).post('/api/auth/login').send({ email, password: 'newsecret' });
    expect(login.status).toBe(200);
  });
});
