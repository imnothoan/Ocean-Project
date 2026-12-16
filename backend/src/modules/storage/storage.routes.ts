import express, { Router } from 'express';
import { z } from 'zod';
import { requireUser } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/errors.js';
import * as storage from './storage.service.js';
import { avatarPreview } from './avatar.js';

/** /api/storage/:bucket/... — upload, delete, list and sign files. */
export const storageRoutes = Router({ mergeParams: true });

// The app sends the raw image bytes with their Content-Type, like Supabase Storage.
storageRoutes.post(
  '/:bucket/object',
  requireUser,
  express.raw({ type: () => true, limit: '10mb' }),
  async (req, res) => {
    const { path, upsert } = z.object({ path: z.string().min(1), upsert: z.string().optional() }).parse(req.query);
    if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'Send the file bytes as the request body', 'empty_file');
    const contentType = (req.headers['content-type'] ?? '').split(';')[0].trim();
    const saved = await storage.upload(req.user!, String(req.params.bucket), path, req.body, contentType, upsert === 'true');
    const avatarUri = req.params.bucket === 'profile-photos' && path === req.user!.id + '/avatar'
      ? await avatarPreview(req.body)
      : undefined;
    res.status(201).json({ ...saved, avatarUri });
  },
);

storageRoutes.delete('/:bucket/object', requireUser, async (req, res) => {
  const { paths } = z.object({ paths: z.array(z.string().min(1)).min(1).max(100) }).parse(req.body);
  res.json(await storage.remove(req.user!, String(req.params.bucket), paths));
});

storageRoutes.get('/:bucket/list', async (req, res) => {
  const q = z.object({ prefix: z.string().default(''), search: z.string().default('') }).parse(req.query);
  res.json(await storage.list(req.user ?? null, String(req.params.bucket), q.prefix, q.search));
});

storageRoutes.post('/:bucket/sign', async (req, res) => {
  const body = z.object({ path: z.string().min(1), expiresIn: z.number().int().min(1).max(7 * 24 * 3600) }).parse(req.body);
  const signedUrl = await storage.signedUrl(req.user ?? null, String(req.params.bucket), body.path, body.expiresIn);
  res.json({ signedUrl });
});

/** GET /files/:bucket/<path> — public buckets are open, private ones need a signed link. */
export const fileRoutes = Router();

fileRoutes.get('/:bucket/*name', async (req, res) => {
  const bucketId = String(req.params.bucket);
  const name = ([] as string[]).concat((req.params as { name: string[] | string }).name).join('/');
  const bucket = await storage.getBucket(bucketId);
  if (!bucket.public && !storage.verifyFileToken(String(req.query.token ?? ''), bucketId, name)) {
    throw new HttpError(403, 'This file needs a valid link', 'forbidden');
  }
  res.setHeader('Cache-Control', bucket.public ? 'public, max-age=300' : 'private, max-age=60');
  res.sendFile(storage.filePath(bucketId, name), { dotfiles: 'allow' }, error => {
    if (error && !res.headersSent) res.status(404).json({ error: { message: 'File not found' } });
  });
});
