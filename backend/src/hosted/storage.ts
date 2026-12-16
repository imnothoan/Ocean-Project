import express, { Router } from 'express';
import { z } from 'zod';
import { client, downloadPrivate, route, tokenOf, url, value } from './client.js';
import { invalidateAvatar, ownAvatar } from './avatars.js';
import { privateImage, privatePreview, isPublicAlbum, publicCard, forgetCard } from '../modules/storage/previews.js';
import { HttpError } from '../middleware/errors.js';

export const files = Router();
const noStore: express.RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
};
files.get('/api/profiles/:id/avatar', noStore, route(async (_db, req, uid) => {
  const owner = z.uuid().parse(req.params.id);
  const token = tokenOf(req)!;
  if (owner === uid) return ownAvatar(uid, token);
  const path = owner + '/avatar';
  return privatePreview(uid, 'avatar', path, etag => downloadPrivate(token, 'profile-photos', path, etag));
}));
const buckets = z.enum(['profile-photos', 'event-photos', 'community-photos', 'report-evidence']);
const name = z
  .string()
  .min(1)
  .refine((s) => s.split('/').every((part) => part && part !== '.' && part !== '..'));
files.get('/api/storage/report-evidence/preview', noStore, route(async (_db, req, uid) => {
  const path = name.parse(req.query.path);
  return privatePreview(uid, 'evidence', path, etag => downloadPrivate(tokenOf(req)!, 'report-evidence', path, etag));
}));
files.post(
  '/api/storage/:bucket/object',
  express.raw({ type: () => true, limit: '10mb' }),
  route(
    async (db, req, uid) => {
      const bucket = buckets.parse(req.params.bucket);
      if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'Choose an image to upload.');
      const path = name.parse(req.query.path);
      const saved = value(
        await db.storage.from(bucket).upload(path, req.body, {
          contentType: req.get('Content-Type')?.split(';')[0],
          upsert: req.query.upsert === 'true',
        }),
      );
      if (bucket === 'profile-photos' && path === uid + '/avatar') {
        await invalidateAvatar(uid);
        return { ...saved, avatarUri: await privateImage(req.body, 'avatar') };
      }
      forgetCard(bucket, path);
      return saved;
    },
    'member',
    201,
  ),
);
files.delete(
  '/api/storage/:bucket/object',
  route(async (db, req, uid) => {
    const bucket = buckets.parse(req.params.bucket);
    const paths = z.array(name).min(1).max(100).parse(req.body.paths);
    const removed = value(await db.storage.from(bucket).remove(paths));
    if (bucket === 'profile-photos' && paths.includes(uid + '/avatar')) await invalidateAvatar(uid);
    for (const path of paths) forgetCard(bucket, path);
    return removed;
  }),
);
files.get(
  '/api/storage/:bucket/list',
  route(
    async (db, req) =>
      value(
        await db.storage
          .from(buckets.parse(req.params.bucket))
          .list(String(req.query.prefix ?? '').replace(/\/+$/, ''), {
            search: String(req.query.search ?? ''),
          }),
      ),
    'public',
  ),
);
files.post(
  '/api/storage/:bucket/sign',
  route(async (db, req) => {
    const body = z.object({ path: name, expiresIn: z.number().int().min(1).max(604800) }).parse(req.body);
    const data = value(
      await db.storage.from(buckets.parse(req.params.bucket)).createSignedUrl(body.path, body.expiresIn),
    );
    if (!data) throw new HttpError(404, 'Photo not found.');
    // Keep the laptop origin for the phone even when testing against a loopback Storage server.
    const signed = new URL(data.signedUrl);
    const prefix = '/storage/v1/object/sign/';
    if (signed.origin !== new URL(url).origin || !signed.pathname.startsWith(prefix))
      throw new HttpError(502, 'Unexpected photo link.');
    return { signedUrl: '/files/signed/' + signed.pathname.slice(prefix.length) + signed.search };
  }, 'public'),
);
files.get('/files/signed/:bucket/*name', async (req, res) => {
  const bucket = buckets.parse(req.params.bucket);
  const path = name.parse([req.params.name].flat().join('/')).split('/').map(encodeURIComponent).join('/');
  const target = new URL(url + '/storage/v1/object/sign/' + bucket + '/' + path);
  target.searchParams.set('token', z.string().min(1).parse(req.query.token));
  await serveFile(target.href, res, true);
});
files.get('/files/:bucket/*name', async (req, res) => {
  const bucket = z.enum(['community-photos', 'profile-photos', 'event-photos']).parse(req.params.bucket);
  const path = name.parse([req.params.name].flat().join('/'));
  const target = client().storage.from(bucket).getPublicUrl(path).data.publicUrl;
  if (req.query.size === 'card' && isPublicAlbum(bucket)) {
    const card = await publicCard(bucket, path, async () => {
      const image = await fetch(target, { signal: AbortSignal.timeout(20000) });
      if (!image.ok) throw new HttpError(image.status, 'Photo unavailable.');
      return Buffer.from(await image.arrayBuffer());
    });
    res.set('Cache-Control', 'public, max-age=300').type(card.type).send(card.bytes);
    return;
  }
  await serveFile(target, res, false);
});
async function serveFile(target: string, res: express.Response, signed: boolean) {
  const image = await fetch(target, { signal: AbortSignal.timeout(20000) });
  if (!image.ok || !image.body) throw new HttpError(image.status || 502, 'Photo unavailable.');
  res.setHeader('Content-Type', image.headers.get('content-type') || 'application/octet-stream');
  res.setHeader('Cache-Control', signed ? 'private, no-store' : 'public, max-age=300');
  const { pipeline } = await import('node:stream/promises');
  await pipeline(image.body.values(), res);
}
