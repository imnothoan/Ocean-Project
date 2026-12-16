import { Router } from 'express';
import { z } from 'zod';
import { authCall, tokenOf } from './client.js';
import { prepareAvatar } from './avatars.js';
import { HttpError } from '../middleware/errors.js';

export const authRoutes = Router();
const email = z.string().trim().email();
const credentials = z.object({ email, password: z.string().min(1).max(200) });
for (const [route, path] of [
  ['signup', 'signup'],
  ['login', 'token?grant_type=password'],
  ['refresh', 'token?grant_type=refresh_token'],
]) {
  authRoutes.post('/' + route, async (req, res) => {
    const body =
      route === 'refresh'
        ? z.object({ refresh_token: z.string().min(1) }).parse(req.body)
        : credentials.parse(req.body);
    const session = await authCall(path, 'POST', body);
    if (!session?.access_token)
      throw new HttpError(403, 'Check your email to confirm your account.', 'email_not_confirmed');
    res.status(route === 'signup' ? 201 : 200).json({ session });
    // Start the old, potentially multi-MB photo in parallel with the phone
    // opening the account. A failed photo must never delay sign-in.
    if (route === 'login' && session.user?.id)
      void prepareAvatar(session.user.id, session.access_token).catch(() => {});
  });
}
authRoutes.get('/me', async (req, res) =>
  res.json({ user: await authCall('user', 'GET', undefined, tokenOf(req)) }),
);
authRoutes.post('/logout', async (req, res) => {
  if (tokenOf(req)) await authCall('logout?scope=local', 'POST', undefined, tokenOf(req));
  res.status(204).end();
});
authRoutes.post('/resend', async (req, res) => {
  await authCall('resend', 'POST', { type: 'signup', email: email.parse(req.body.email) });
  res.json({ ok: true });
});
authRoutes.post('/recover', async (req, res) => {
  await authCall('recover', 'POST', { email: email.parse(req.body.email) });
  res.json({ ok: true });
});
authRoutes.post('/recover/verify', async (req, res) => {
  const body = z.union([
    z.object({ email, token: z.string().regex(/^\d{6,10}$/) }),
    z.object({ token_hash: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(256) }),
  ]).parse(req.body);
  const session = await authCall('verify', 'POST', { ...body, type: 'recovery' });
  res.json({ recovery_token: session.access_token, user: session.user });
});
authRoutes.post('/password', async (req, res) => {
  await authCall(
    'user',
    'PUT',
    z.object({ password: z.string().min(6).max(200) }).parse(req.body),
    tokenOf(req),
  );
  res.json({ ok: true });
});
