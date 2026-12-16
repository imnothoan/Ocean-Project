import express, { Router } from 'express';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { forRequest } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/errors.js';
import * as storage from './storage.service.js';
import { cardImage, isPublicAlbum, privateImage } from './previews.js';

/** /api/storage/:bucket/... — upload, delete, list and sign files. */
export const storageRoutes = Router({ mergeParams: true });

storageRoutes.get('/report-evidence/preview', requireUser, async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const path = storage.checkName(z.string().min(1).parse(req.query.path));
  const allowed = await forRequest(req, db =>
    db.query("select 1 from storage.objects where bucket_id = 'report-evidence' and name = $1", [path]));
  const bytes = allowed.rowCount ? await readFile(storage.filePath('report-evidence', path)) : null;
  res.json({ uri: bytes ? await privateImage(bytes, 'evidence') : '' });
});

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
      ? await privateImage(req.body, 'avatar')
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
  if (bucket.public && req.query.size === 'card' && isPublicAlbum(bucketId)) {
    const bytes = await readFile(storage.filePath(bucketId, name)).catch(() => null);
    if (!bytes) throw new HttpError(404, 'File not found.');
    const card = await cardImage(bytes);
    res.type(card.type).send(card.bytes);
    return;
  }
  res.sendFile(storage.filePath(bucketId, name), { dotfiles: 'allow' }, error => {
    if (error && !res.headersSent) res.status(404).json({ error: { message: 'File not found' } });
  });
});
