import request from 'supertest';
import type { Express } from 'express';

export const ids = {
  admin: '00000000-0000-4000-8000-000000000001',
  demo: '00000000-0000-4000-8000-000000000002',
  linh: '00000000-0000-4000-8000-000000000003',
  minh: '00000000-0000-4000-8000-000000000004',
};

/** Sign in a seeded account (password Ocean@123) and return its bearer header. */
export async function signIn(app: Express, email: string) {
  const res = await request(app).post('/api/auth/login').send({ email, password: 'Ocean@123' });
  if (res.status !== 200) throw new Error(`Could not sign in ${email}: ${res.text}`);
  return { Authorization: `Bearer ${res.body.session.access_token}` };
}

// 1x1 transparent PNG
export const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
