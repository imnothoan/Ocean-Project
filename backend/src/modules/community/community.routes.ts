import { moderateComment } from './toxic.service.js';
import { Router } from 'express';
import { z } from 'zod';
import { forRequest, one } from '../../db/request.js';
import { remove } from '../storage/storage.service.js';
import { requireUser, requireAdmin } from '../../middleware/auth.js';
import {
  postFiles,
  postEdit,
  noteText,
  reply,
  flag,
  feed,
  feedFilters,
  memberPage,
  memberPageSize,
} from './community.service.js';

export const communityRoutes = Router();

// Member posts are "posts"; partner group field notes are "notes".
const kinds = {
  posts: { likes: 'public.post_likes', comments: 'public.post_comments' },
  notes: { likes: 'public.field_note_likes', comments: 'public.field_note_comments' },
};
const kind = (value: string) => kinds[z.enum(['posts', 'notes']).parse(value)];

communityRoutes.get('/feed', async (req, res) => {
  const filter = feedFilters.parse(req.query);
  res.json(await forRequest(req, (db) => feed(db, req.user?.id ?? null, filter)));
});

communityRoutes.get('/members/:id/activity', async (req, res) => {
  const author = z.uuid().parse(req.params.id);
  const { before, afterId } = memberPage.parse(req.query);
  const result = await forRequest(req, async (db) => {
    const { rows } = await db.query(
      `select id, body, topic, location, photo_paths,
              to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at
       from public.community_posts
       where author_id = $1 and ($2::timestamptz is null or created_at < $2
             or (created_at = $2 and id > $3::uuid))
       order by community_posts.created_at desc, id limit $4`,
      [author, before ?? null, afterId ?? null, memberPageSize + 1],
    );
    const page = { posts: rows.slice(0, memberPageSize), hasMore: rows.length > memberPageSize };
    if (before) return page;
    const counts = await db.query(
      'select count(*)::integer as total from public.community_posts where author_id = $1',
      [author],
    );
    const standing = req.user
      ? (
          await db.query(
            "select points::integer, place::integer from public.ocean_leaderboard('all') where member_id = $1",
            [author],
          )
        ).rows[0]
      : null;
    return { ...page, total: counts.rows[0].total, standing: standing ?? null };
  });
  res.json(result);
});

communityRoutes.get('/posts', async (req, res) => {
  const { rows } = await forRequest(req, (db) =>
    db.query(
      'select id, author_id, body, topic, created_at from public.community_posts order by created_at desc limit 20',
    ),
  );
  res.json(rows);
});

communityRoutes.post('/posts', requireUser, async (req, res) => {
  const body = z
    .object({
      id: z.string().uuid().optional(),
      body: z.string().trim().min(3).max(2000),
      topic: z.string().max(80).default(''),
      location: z.string().max(150).default(''),
      mention: z.string().max(150).default(''),
      group_id: z.string().min(1).max(120).nullish(),
      photo_paths: z.array(z.string()).max(4).default([]),
    })
    .parse(req.body);
  const row = await forRequest(req, async (db) =>
    one(
      (
        await db.query(
          `insert into public.community_posts (id, author_id, body, topic, location, mention, photo_paths, group_id)
           values (coalesce($1, gen_random_uuid()), auth.uid(), $2, $3, $4, $5, $6, $7) returning *`,
          [
            body.id ?? null,
            body.body,
            body.topic,
            body.location,
            body.mention,
            body.photo_paths,
            body.group_id ?? null,
          ],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

// Number of posts written by the signed-in member.
communityRoutes.get('/posts/mine/count', requireUser, async (req, res) => {
  const { rows } = await forRequest(req, (db) =>
    db.query('select count(*)::int as count from public.community_posts where author_id = auth.uid()'),
  );
  res.json(rows[0]);
});

// Posts the member liked or commented on since the start of their day (daily mission).
communityRoutes.get('/supported', requireUser, async (req, res) => {
  const { since } = z.object({ since: z.string().datetime({ offset: true }) }).parse(req.query);
  const { rows } = await forRequest(req, (db) =>
    db.query('select public.supported_posts_since(day_start => $1) as count', [since]),
  );
  res.json(rows[0]);
});

communityRoutes.put('/:kind/:id/like', requireUser, async (req, res) => {
  const { likes } = kind(String(req.params.kind));
  await forRequest(req, (db) =>
    db.query(`insert into ${likes} (post_id) values ($1) on conflict do nothing`, [req.params.id]),
  );
  res.status(204).end();
});

communityRoutes.delete('/:kind/:id/like', requireUser, async (req, res) => {
  const { likes } = kind(String(req.params.kind));
  await forRequest(req, (db) =>
    db.query(`delete from ${likes} where post_id = $1 and user_id = auth.uid()`, [req.params.id]),
  );
  res.status(204).end();
});

communityRoutes.post('/:kind/:id/comments', requireUser, async (req, res) => {
  const { comments } = kind(String(req.params.kind));
  const { body, parent_id } = reply.parse(req.body);
  await moderateComment(body);
  const row = await forRequest(req, async (db) =>
    one(
      (
        await db.query(
          `insert into ${comments} (post_id, body, parent_id) values ($1, $2, $3) returning id, body, author_id, created_at, parent_id`,
          [req.params.id, body, parent_id ?? null],
        )
      ).rows,
    ),
  );
  res.status(201).json(row);
});

// Groups, their members, public profiles and who the member follows.
communityRoutes.get('/directory', async (req, res) => {
  const result = await forRequest(req, async (db) => {
    const [groups, members, profiles, follows] = [
      await db.query(
        'select id, name, category, description, description_vi, image_key from public.community_groups order by id',
      ),
      await db.query(
        'select group_id, user_id, joined_at from public.community_group_members order by joined_at desc',
      ),
      await db.query(
        'select id, display_name, handle, bio, location, interests, verified_volunteer, demo_avatar_path from public.ocean_profiles order by display_name',
      ),
      req.user
        ? await db.query(
            'select followed_id from public.community_follows where follower_id = auth.uid()',
          )
        : { rows: [] },
    ];
    return {
      groups: groups.rows,
      members: members.rows,
      profiles: profiles.rows,
      followed: follows.rows.map((r) => r.followed_id),
    };
  });
  res.json(result);
});

communityRoutes.put('/follows/:userId', requireUser, async (req, res) => {
  await forRequest(req, (db) =>
    db.query('insert into public.community_follows (followed_id) values ($1) on conflict do nothing', [
      req.params.userId,
    ]),
  );
  res.status(204).end();
});

communityRoutes.delete('/follows/:userId', requireUser, async (req, res) => {
  await forRequest(req, (db) =>
    db.query(
      'delete from public.community_follows where follower_id = auth.uid() and followed_id = $1',
      [req.params.userId],
    ),
  );
  res.status(204).end();
});

communityRoutes.put('/groups/:id/membership', requireUser, async (req, res) => {
  await forRequest(req, (db) =>
    db.query(
      'insert into public.community_group_members (group_id) values ($1) on conflict do nothing',
      [req.params.id],
    ),
  );
  res.status(204).end();
});

communityRoutes.delete('/groups/:id/membership', requireUser, async (req, res) => {
  await forRequest(req, (db) =>
    db.query(
      'delete from public.community_group_members where group_id = $1 and user_id = auth.uid()',
      [req.params.id],
    ),
  );
  res.status(204).end();
});

communityRoutes.patch('/posts/:id', requireUser, async (req, res) => {
  const edit = postEdit.parse(req.body);
  res.json(
    await forRequest(req, async (db) =>
      one(
        (
          await db.query(
            'update public.community_posts set body=$2, topic=$3, location=$4, mention=$5 where id=$1 returning *',
            [req.params.id, edit.body, edit.topic, edit.location, edit.mention],
          )
        ).rows,
      ),
    ),
  );
});

communityRoutes.delete('/posts/:id', requireUser, async (req, res) => {
  const post = await forRequest(req, async (db) =>
    one(
      (
        await db.query(
          'delete from public.community_posts where id=$1 returning id,author_id,photo_paths',
          [req.params.id],
        )
      ).rows,
    ),
  );
  const files = postFiles(post);
  const removed = files.length
    ? await remove(req.user!, 'community-photos', files).catch(() => [])
    : [];
  res.json({ mediaPending: removed.length < files.length });
});

communityRoutes.patch('/:kind/:id/comments/:comment', requireUser, async (req, res) => {
  const { comments } = kind(String(req.params.kind));
  const { body } = noteText.parse(req.body);
  await moderateComment(body);
  res.json(
    await forRequest(req, async (db) =>
      one(
        (
          await db.query(
            `update ${comments} set body=$3 where post_id=$1 and id=$2 returning id,body`,
            [req.params.id, req.params.comment, body],
          )
        ).rows,
      ),
    ),
  );
});

communityRoutes.delete('/:kind/:id/comments/:comment', requireUser, async (req, res) => {
  const { comments } = kind(String(req.params.kind));
  await forRequest(req, async (db) =>
    one(
      (
        await db.query(`delete from ${comments} where post_id=$1 and id=$2 returning id`, [
          req.params.id,
          req.params.comment,
        ])
      ).rows,
    ),
  );
  res.status(204).end();
});

communityRoutes.post('/posts/:id/flags', requireUser, async (req, res) => {
  const { reason } = flag.parse(req.body);
  await forRequest(req, (db) =>
    db.query(
      'insert into public.community_flags(post_id,reason) values ($1,$2) on conflict do nothing',
      [req.params.id, reason],
    ),
  );
  res.status(204).end();
});

communityRoutes.get('/moderation', requireUser, requireAdmin, async (req, res) => {
  res.json(
    await forRequest(
      req,
      async (db) => (await db.query('select * from public.community_review_queue()')).rows,
    ),
  );
});

communityRoutes.delete('/moderation/:id', requireUser, requireAdmin, async (req, res) => {
  await forRequest(req, async (db) =>
    one(
      (await db.query('delete from public.community_flags where id=$1 returning id', [req.params.id]))
        .rows,
    ),
  );
  res.status(204).end();
});
