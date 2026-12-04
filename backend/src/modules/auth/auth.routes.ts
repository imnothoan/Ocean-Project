import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../middleware/errors.js';
import { readUser, requireUser } from '../../middleware/auth.js';
import * as auth from './auth.service.js';
import { verifyAccessToken } from './tokens.js';

export const authRoutes = Router();

const email = z.string().trim().toLowerCase().email();
const credentials = z.object({ email, password: z.string().min(1).max(200) });

authRoutes.post('/signup', async (req, res) => {
  const body = credentials.extend({ password: z.string().min(6).max(200) }).parse(req.body);
  res.status(201).json({ session: await auth.signUp(body.email, body.password) });
});

authRoutes.post('/login', async (req, res) => {
  const body = credentials.parse(req.body);
  res.json({ session: await auth.signIn(body.email, body.password) });
});

authRoutes.post('/refresh', async (req, res) => {
  const body = z.object({ refresh_token: z.string().min(10) }).parse(req.body);
  res.json({ session: await auth.refresh(body.refresh_token) });
});

authRoutes.post('/logout', async (req, res) => {
  const body = z.object({ refresh_token: z.string().optional() }).parse(req.body ?? {});
  await auth.signOut(body.refresh_token);
  res.status(204).end();
});

authRoutes.get('/me', readUser, requireUser, async (req, res) => {
  res.json({ user: await auth.getUser(req.user!.id) });
});

// Accounts are active as soon as they are created, so there is nothing to resend.
authRoutes.post('/resend', (_req, res) => {
  res.json({ ok: true });
});

authRoutes.post('/recover', async (req, res) => {
  const body = z.object({ email }).parse(req.body);
  await auth.requestPasswordReset(body.email);
  res.json({ ok: true });
});

authRoutes.post('/recover/verify', async (req, res) => {
  const body = z.object({ email, token: z.string().regex(/^\d{6}$/) }).parse(req.body);
  res.json(await auth.verifyPasswordReset(body.email, body.token));
});

authRoutes.post('/password', async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
  const user = verifyAccessToken(token, 'recovery') ?? verifyAccessToken(token);
  if (!user) throw new HttpError(401, 'Your reset link has expired. Request a new code.', 'session_expired');
  const body = z.object({ password: z.string().min(6).max(200) }).parse(req.body);
  await auth.changePassword(user.id, body.password);
  res.json({ ok: true });
});
