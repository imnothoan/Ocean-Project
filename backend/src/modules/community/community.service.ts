import { z } from 'zod';
import type { Queryable } from '../../db/pool.js';

export const feedFilters = z.object({
  author: z.string().uuid().optional(),
  post: z.string().uuid().optional(),
  group: z.string().trim().min(1).max(120).optional(),
});

// Both columns are needed to move past posts that have the same timestamp.
export const memberPage = z
  .object({
    before: z.iso.datetime({ offset: true }).optional(),
    afterId: z.uuid().optional(),
  })
  .refine(
    (page) => Boolean(page.before) === Boolean(page.afterId),
    'Supply both parts of the post cursor.',
  );
export const memberPageSize = 12;

/**
 * The community feed: the latest member posts with their author, likes and
 * comments, merged with the latest field notes published by partner groups.
 * Each item has the shape the app's feed cards expect.
 */
export async function feed(
  db: Queryable,
  userId: string | null,
  filter: z.infer<typeof feedFilters> = {},
) {
  const posts = await db.query(
    `select p.id, p.author_id, p.body, p.topic, p.created_at, p.location, p.mention, p.photo_paths, p.group_id,
       (select row_to_json(x) from (select display_name, handle, bio, location, interests, verified_volunteer, demo_avatar_path
          from public.ocean_profiles pr where pr.id = p.author_id) x) as profile,
       (select count(*)::int from public.post_likes l where l.post_id = p.id) as likes,
       exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = $1) as liked,
       coalesce((select json_agg(json_build_object('id', c.id, 'parent_id', c.parent_id, 'body', c.body, 'author_id', c.author_id, 'created_at', c.created_at)
                 order by c.created_at desc) from public.post_comments c where c.post_id = p.id), '[]') as comments
     from public.community_posts p
     where ($2::uuid is null or p.author_id = $2) and ($3::uuid is null or p.id = $3) and ($4::text is null or p.group_id = $4)
     order by p.created_at desc, p.id
     limit 30`,
    [userId, filter.author ?? null, filter.post ?? null, filter.group ?? null],
  );
  const notes = filter.author
    ? { rows: [] }
    : await db.query(
        `select n.id, n.title, n.body, n.title_vi, n.body_vi, n.created_at, n.source_name, n.source_url, n.image_key,
       json_build_object('id', g.id, 'name', g.name, 'image_key', g.image_key) as publisher,
       (select count(*)::int from public.field_note_likes l where l.post_id = n.id) as likes,
       exists (select 1 from public.field_note_likes l where l.post_id = n.id and l.user_id = $1) as liked,
       coalesce((select json_agg(json_build_object('id', c.id, 'parent_id', c.parent_id, 'body', c.body, 'body_vi', c.body_vi, 'author_id', c.author_id, 'created_at', c.created_at)
                 order by c.created_at desc) from public.field_note_comments c where c.post_id = n.id), '[]') as comments
     from public.community_field_notes n
     join public.community_groups g on g.id = n.group_id
     where ($2::uuid is null or n.id = $2) and ($3::text is null or n.group_id = $3)
     order by n.created_at desc, n.id
     limit 30`,
        [userId, filter.post ?? null, filter.group ?? null],
      );
  const items = [
    ...posts.rows.map((p) => ({
      post: {
        id: p.id,
        author_id: p.author_id,
        body: p.body,
        topic: p.topic,
        created_at: p.created_at,
        group_id: p.group_id,
        location: p.location,
        mention: p.mention,
        photo_paths: p.photo_paths,
      },
      profile: p.profile,
      likes: p.likes,
      liked: p.liked,
      comments: p.comments,
    })),
    ...notes.rows.map((n) => ({
      post: {
        id: n.id,
        author_id: null,
        body: n.body,
        topic: n.title,
        created_at: n.created_at,
        location: '',
        mention: '',
      },
      publisher: n.publisher,
      article: {
        source_name: n.source_name,
        source_url: n.source_url,
        image_key: n.image_key,
        title_vi: n.title_vi,
        body_vi: n.body_vi,
      },
      profile: null,
      likes: n.likes,
      liked: n.liked,
      comments: n.comments,
    })),
  ];
  const time = (value: string | Date) => new Date(value).toISOString();
  return items.sort(
    (a, b) =>
      time(b.post.created_at).localeCompare(time(a.post.created_at)) ||
      a.post.id.localeCompare(b.post.id),
  );
}

export const postEdit = z
  .object({
    body: z.string().trim().min(3).max(2000),
    topic: z.string().trim().max(80),
    location: z.string().trim().max(150),
    mention: z.string().trim().max(150),
  })
  .strict();
export const noteText = z.object({ body: z.string().trim().min(1).max(2000) });
export const reply = noteText.extend({ parent_id: z.uuid().nullish() });
export const flag = z.object({ reason: z.enum(['spam', 'abuse', 'unsafe', 'other']) });

// Never remove a path supplied by a post that belongs to another upload.
export function postFiles(post: { id: string; author_id: string; photo_paths: string[] }) {
  const prefix = post.author_id + '/' + post.id + '/';
  return post.photo_paths.filter(
    (name) =>
      name.startsWith(prefix) &&
      /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(name.slice(prefix.length)),
  );
}
