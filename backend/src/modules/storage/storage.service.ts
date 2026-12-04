import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { asUser, query, type DbUser } from '../../db/pool.js';
import { HttpError } from '../../middleware/errors.js';

export const uploadRoot = path.resolve(env.UPLOAD_DIR);

type Bucket = { id: string; public: boolean; file_size_limit: number | null; allowed_mime_types: string[] | null };

export async function getBucket(id: string) {
  const { rows } = await query<Bucket>('select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Bucket not found', 'bucket_not_found');
  return rows[0];
}

/** Object names look like "<user id>/<more>/<file>.jpg": no empty parts, no "..". */
export function checkName(name: string) {
  if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(name) || name.split('/').some(part => part === '..' || part === '.')) {
    throw new HttpError(400, 'Invalid file path', 'invalid_path');
  }
  return name;
}

export function filePath(bucket: string, name: string) {
  const full = path.resolve(uploadRoot, bucket, checkName(name));
  if (!full.startsWith(path.resolve(uploadRoot, bucket) + path.sep)) throw new HttpError(400, 'Invalid file path', 'invalid_path');
  return full;
}

/**
 * Save an upload. The row in storage.objects is written as the member, so the
 * same row level security rules that guarded Supabase Storage decide who may
 * write where (for example only into a folder named after your own id).
 */
export async function upload(user: DbUser, bucketId: string, name: string, bytes: Buffer, contentType: string, upsert: boolean) {
  const bucket = await getBucket(bucketId);
  checkName(name);
  if (!bytes.length) throw new HttpError(400, 'The file is empty', 'empty_file');
  if (bucket.file_size_limit && bytes.length > bucket.file_size_limit) throw new HttpError(413, 'File is too large', 'too_large');
  if (bucket.allowed_mime_types && !bucket.allowed_mime_types.includes(contentType)) {
    throw new HttpError(415, `File type ${contentType} is not allowed`, 'invalid_mime_type');
  }
  await asUser(user, async db => {
    const sql = upsert
      ? `insert into storage.objects (bucket_id, name, owner, metadata) values ($1, $2, auth.uid(), $3)
         on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`
      : `insert into storage.objects (bucket_id, name, owner, metadata) values ($1, $2, auth.uid(), $3)`;
    await db.query(sql, [bucketId, name, { mimetype: contentType, size: bytes.length }]).catch(error => {
      if (error.code === '42501') throw new HttpError(403, 'new row violates row-level security policy', 'Unauthorized');
      if (error.code === '23505') throw new HttpError(409, 'The resource already exists', 'Duplicate');
      throw error;
    });
    const target = filePath(bucketId, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  });
  return { path: name, fullPath: `${bucketId}/${name}` };
}

/** Delete the objects the member may delete; others are silently skipped, as in Supabase. */
export async function remove(user: DbUser, bucketId: string, names: string[]) {
  names.forEach(checkName);
  const removed = await asUser(user, db =>
    db.query<{ name: string }>('delete from storage.objects where bucket_id = $1 and name = any($2) returning name', [bucketId, names]),
  );
  await Promise.all(removed.rows.map(row => rm(filePath(bucketId, row.name), { force: true })));
  return removed.rows;
}

export async function list(user: DbUser | null, bucketId: string, prefix: string, search: string) {
  const folder = prefix.replace(/\/+$/, '');
  const { rows } = await asUser(user, db =>
    db.query<{ name: string; id: string; updated_at: string; created_at: string; metadata: object }>(
      `select substr(name, length($2) + 2) as name, id, updated_at, created_at, metadata
       from storage.objects
       where bucket_id = $1 and name like $2 || '/%' and position('/' in substr(name, length($2) + 2)) = 0
         and substr(name, length($2) + 2) ilike '%' || $3 || '%'
       order by name`,
      [bucketId, folder, search],
    ),
  );
  return rows;
}

/** A link that opens a private file for a limited time, after checking the member may read it. */
export async function signedUrl(user: DbUser | null, bucketId: string, name: string, expiresIn: number) {
  checkName(name);
  const { rows } = await asUser(user, db =>
    db.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [bucketId, name]),
  );
  if (!rows[0]) throw new HttpError(400, 'Object not found', 'not_found');
  const token = jwt.sign({ bucket: bucketId, name, purpose: 'file' }, env.JWT_SECRET, { expiresIn });
  // Relative, so a phone on the LAN and the browser both prefix their own API address.
  return `/files/${bucketId}/${name}?token=${token}`;
}

export function verifyFileToken(token: string, bucketId: string, name: string) {
  try {
    const claims = jwt.verify(token, env.JWT_SECRET) as { bucket: string; name: string; purpose: string };
    return claims.purpose === 'file' && claims.bucket === bucketId && claims.name === name;
  } catch {
    return false;
  }
}
