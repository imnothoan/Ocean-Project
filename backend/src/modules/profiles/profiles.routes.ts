import { Router } from 'express';
import { readFile } from 'node:fs/promises';
import { filePath } from '../storage/storage.service.js';
import { privateImage } from '../storage/previews.js';
import { z } from 'zod';
import { forRequest, one } from '../../db/request.js';
import { requireUser } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/errors.js';

export const profileRoutes = Router();

profileRoutes.get('/:id/avatar', requireUser, async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const name = z.uuid().parse(req.params.id) + '/avatar';
  const allowed = await forRequest(req, db =>
    db.query("select 1 from storage.objects where bucket_id = 'profile-photos' and name = $1", [name]));
  const bytes = allowed.rowCount ? await readFile(filePath('profile-photos', name)) : null;
  res.json({ uri: bytes ? await privateImage(bytes, 'avatar') : '' });
});

const uuidList = z
  .string()
  .default('')
  .transform(s => s.split(',').filter(Boolean))
  .pipe(z.array(z.string().uuid()).max(500));

// Public member names; GET /api/profiles?ids=a,b
profileRoutes.get('/', async (req, res) => {
  const ids = uuidList.parse(req.query.ids);
  if (!ids.length) return void res.json([]);
  const { rows } = await forRequest(req, db =>
    db.query('select id, display_name, handle, bio, location, interests, verified_volunteer, demo_avatar_path from public.ocean_profiles where id = any($1)', [ids]),
  );
  res.json(rows);
});

const profileColumns = 'display_name, handle, bio, location, interests, verified_volunteer, demo_avatar_path, public_ranking';

profileRoutes.get('/me', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, db => db.query(`select ${profileColumns} from public.ocean_profiles where id = auth.uid()`));
  res.json(rows[0] ?? null);
});

// Create or update the member's public profile.
profileRoutes.put('/me', requireUser, async (req, res) => {
  const body = z
    .object({
      display_name: z.string().trim().min(1).max(80),
      handle: z.string().regex(/^[a-z0-9_]{3,30}$/).nullable().default(null),
      bio: z.string().max(150).default(''),
      location: z.string().max(150).default(''),
      interests: z.array(z.string()).max(12).default([]),
    })
    .parse(req.body);
  const row = await forRequest(req, async db =>
    one(
      (
        await db.query(
          `insert into public.ocean_profiles (id, display_name, handle, bio, location, interests)
           values (auth.uid(), $1, $2, $3, $4, $5)
           on conflict (id) do update set display_name = excluded.display_name, handle = excluded.handle,
             bio = excluded.bio, location = excluded.location, interests = excluded.interests
           returning ${profileColumns}`,
          [body.display_name, body.handle, body.bio, body.location, body.interests],
        ).catch(error => {
          if (error.code === '23505') throw new HttpError(409, 'Tên người dùng này đã có người sử dụng.', '23505');
          throw error;
        })
      ).rows,
    ),
  );
  res.json(row);
});

// Join or leave the public leaderboard (creates a profile with just a name if needed).
profileRoutes.put('/me/ranking', requireUser, async (req, res) => {
  const body = z.object({ public_ranking: z.boolean(), display_name: z.string().trim().min(1).max(80).optional() }).parse(req.body);
  const row = await forRequest(req, async db => {
    if (body.display_name)
      await db.query('insert into public.ocean_profiles (id, display_name) values (auth.uid(), $1) on conflict (id) do nothing', [body.display_name]);
    return one(
      (await db.query(`update public.ocean_profiles set public_ranking = $1 where id = auth.uid() returning ${profileColumns}`, [body.public_ranking])).rows,
      'Create a profile first.',
    );
  });
  res.json(row);
});
