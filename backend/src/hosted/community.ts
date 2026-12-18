import { moderateComment } from '../modules/community/toxic.service.js';
import { Router } from 'express';
import { z } from 'zod';
import {
  postFiles,
  postEdit,
  noteText,
  reply,
  flag,
  feedFilters,
  memberPage,
  memberPageSize,
} from '../modules/community/community.service.js';
import { allPages, fields, route, value } from './client.js';

export const community = Router();
const profile = 'id,display_name,handle,bio,location,interests,verified_volunteer,demo_avatar_path';
const ownProfile = 'display_name,handle,bio,location,interests,verified_volunteer,demo_avatar_path,public_ranking';
community.get(
  '/profiles',
  route(async (db, req) => {
    if (!req.query.ids) return [];
    const ids = z.array(z.string().uuid()).max(500).parse(String(req.query.ids).split(','));
    return value(await db.from('ocean_profiles').select(profile).in('id', ids));
  }, 'public'),
);
community.get(
  '/profiles/me',
  route(async (db, _, uid) =>
    value(await db.from('ocean_profiles').select(ownProfile).eq('id', uid).maybeSingle()),
  ),
);
community.put(
  '/profiles/me',
  route(async (db, req, uid) =>
    value(
      await db
        .from('ocean_profiles')
        .upsert({
          ...fields(req.body, 'display_name handle bio location interests'),
          id: uid,
        })
        .select(ownProfile)
        .single(),
    ),
  ),
);
community.put(
  '/profiles/me/ranking',
  route(async (db, req, uid) => {
    const ranking = z.boolean().parse(req.body.public_ranking);
    if (req.body.display_name)
      value(
        await db
          .from('ocean_profiles')
          .upsert({ id: uid, display_name: req.body.display_name }, { ignoreDuplicates: true }),
      );
    return value(
      await db
        .from('ocean_profiles')
        .update({ public_ranking: ranking })
        .eq('id', uid)
        .select(ownProfile)
        .single(),
    );
  }),
);
const postFields = 'id,author_id,body,topic,created_at,location,mention,photo_paths,group_id';
const comments = 'id,body,author_id,created_at,parent_id';
community.get(
  '/community/feed',
  route(async (db, req, uid) => {
    const filter = feedFilters.parse(req.query);
    let postsQuery = db
      .from('community_posts')
      .select(`${postFields},reactions:post_likes(user_id),replies:post_comments(${comments})`);
    let notesQuery = db
      .from('community_field_notes')
      .select(
        'id,title,body,title_vi,body_vi,created_at,source_name,source_url,image_key,' +
          'publisher:community_groups(id,name,image_key),replies:field_note_comments(id,body,body_vi,author_id,created_at,parent_id),reactions:field_note_likes(user_id)',
      );
    if (filter.author) postsQuery = postsQuery.eq('author_id', filter.author);
    if (filter.group) {
      postsQuery = postsQuery.eq('group_id', filter.group);
      notesQuery = notesQuery.eq('group_id', filter.group);
    }
    if (filter.post) {
      postsQuery = postsQuery.eq('id', filter.post);
      notesQuery = notesQuery.eq('id', filter.post);
    }
    const [posts, notes] = await Promise.all([
      postsQuery
        .order('created_at', { ascending: false })
        .order('id')
        .order('created_at', { referencedTable: 'replies', ascending: false })
        .limit(30),
      filter.author
        ? null
        : notesQuery
            .order('created_at', { ascending: false })
            .order('id')
            .order('created_at', { referencedTable: 'replies', ascending: false })
            .limit(30),
    ]);
    const members = value(posts) || [];
    // The columns above belong to two distinct foreign-key joins.
    type Note = {
      id: string;
      title: string;
      body: string;
      created_at: string;
      title_vi: string;
      body_vi: string;
      source_name: string;
      source_url: string;
      image_key: string;
      publisher: unknown;
      replies: unknown[];
      reactions: { user_id: string }[];
    };
    const published = (notes ? (value(notes) ?? []) : []) as unknown as Note[];
    const authors = [...new Set(members.map((p) => p.author_id))];
    const profiles = authors.length
      ? value(await db.from('ocean_profiles').select(profile).in('id', authors)) || []
      : [];
    const feed = [
      ...members.map(({ reactions, replies, ...post }) => ({
        post,
        profile: profiles.find((p) => p.id === post.author_id) ?? null,
        liked: reactions.some((r) => r.user_id === uid),
        likes: reactions.length,
        comments: replies,
      })),
      ...published.map((n) => ({
        post: {
          id: n.id,
          body: n.body,
          topic: n.title,
          author_id: null,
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
        comments: n.replies,
        likes: n.reactions.length,
        liked: n.reactions.some((r) => r.user_id === uid),
      })),
    ];
    return feed.sort(
      (a, b) =>
        b.post.created_at.localeCompare(a.post.created_at) || a.post.id.localeCompare(b.post.id),
    );
  }, 'optional'),
);
community.get(
  '/community/members/:id/activity',
  route(async (db, req, uid) => {
    const author = z.uuid().parse(req.params.id);
    const { before, afterId } = memberPage.parse(req.query);
    let posts = db
      .from('community_posts')
      .select('id,body,topic,location,photo_paths,created_at', before ? undefined : { count: 'exact' })
      .eq('author_id', author);
    if (before)
      posts = posts.or(`created_at.lt.${before},and(created_at.eq.${before},id.gt.${afterId})`);
    const [response, rank] = await Promise.all([
      posts
        .order('created_at', { ascending: false })
        .order('id')
        .limit(memberPageSize + 1),
      !before && uid
        ? db
            .rpc('ocean_leaderboard', { period: 'all' })
            .select('points,place')
            .eq('member_id', author)
            .maybeSingle()
        : null,
    ]);
    const rows = value(response) ?? [];
    const page = { posts: rows.slice(0, memberPageSize), hasMore: rows.length > memberPageSize };
    return before ? page : { ...page, total: response.count, standing: rank ? value(rank) : null };
  }, 'optional'),
);
community.get(
  '/community/posts',
  route(
    async (db) =>
      value(
        await db
          .from('community_posts')
          .select(postFields)
          .order('created_at', { ascending: false })
          .limit(20),
      ),
    'public',
  ),
);
community.post(
  '/community/posts',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('community_posts')
          .insert({
            ...fields(req.body, 'id body topic location mention photo_paths group_id'),
            author_id: uid,
          })
          .select(postFields)
          .single(),
      ),
    'member',
    201,
  ),
);
community.get(
  '/community/posts/mine/count',
  route(async (db, _, uid) => {
    const response = await db
      .from('community_posts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', uid);
    value(response);
    return { count: response.count ?? 0 };
  }),
);
community.get(
  '/community/supported',
  route(async (db, req) => ({
    count: value(await db.rpc('supported_posts_since', { day_start: req.query.since })),
  })),
);
for (const [kind, likes, replies] of [
  ['notes', 'field_note_likes', 'field_note_comments'],
  ['posts', 'post_likes', 'post_comments'],
]) {
  const commentRoute = '/community/' + kind + '/:id/comments/:comment';
  community.patch(
    commentRoute,
    route(async (db, req) => {
      const edit = noteText.parse(req.body);
      await moderateComment(edit.body);

      return value(
        await db
          .from(replies)
          .update(edit)
          .eq('post_id', req.params.id)
          .eq('id', req.params.comment)
          .select('id,body')
          .single(),
      );
    }),
  );
  community.delete(
    commentRoute,
    route(
      async (db, req) =>
        value(
          await db
            .from(replies)
            .delete()
            .eq('post_id', req.params.id)
            .eq('id', req.params.comment)
            .select('id')
            .single(),
        ),
      'member',
      204,
    ),
  );
  community.put(
    '/community/' + kind + '/:id/like',
    route(
      async (db, req, uid) => {
        // Column grants on hosted field notes set user_id via auth.uid(). A repeated tap is already saved.
        const write = await db.from(likes).insert({ post_id: req.params.id });
        if (write.error?.code !== '23505') value(write);
      },
      'member',
      204,
    ),
  );
  community.delete(
    '/community/' + kind + '/:id/like',
    route(
      async (db, req, uid) =>
        value(await db.from(likes).delete().eq('post_id', req.params.id).eq('user_id', uid)),
      'member',
      204,
    ),
  );
  community.post(
    '/community/' + kind + '/:id/comments',
    route(
      async (db, req) => {
        const comment = reply.parse(req.body);
        await moderateComment(comment.body);

        return value(
          await db
            .from(replies)
            .insert({ post_id: req.params.id, ...comment })
            .select(comments)
            .single(),
        );
      },
      'member',
      201,
    ),
  );
}
community.get(
  '/community/directory',
  route(async (db, _, uid) => {
    const [groups, members, profiles, followed] = await Promise.all([
      allPages((a, b) =>
        db
          .from('community_groups')
          .select('id,name,category,description,description_vi,image_key')
          .order('id')
          .range(a, b),
      ),
      allPages((a, b) =>
        db
          .from('community_group_members')
          .select('group_id,user_id,joined_at')
          .order('joined_at', { ascending: false })
          .order('group_id')
          .order('user_id')
          .range(a, b),
      ),
      allPages((a, b) =>
        db.from('ocean_profiles').select(profile).order('display_name').order('id').range(a, b),
      ),
      uid
        ? allPages((a, b) =>
            db
              .from('community_follows')
              .select('followed_id')
              .eq('follower_id', uid)
              .order('followed_id')
              .range(a, b),
          )
        : [],
    ]);
    return { groups, members, profiles, followed: followed.map((r) => r.followed_id) };
  }, 'optional'),
);
for (const [path, table, column, owner] of [
  ['/community/groups/:id/membership', 'community_group_members', 'group_id', 'user_id'],
  ['/community/follows/:id', 'community_follows', 'followed_id', 'follower_id'],
]) {
  community.put(
    path,
    route(
      async (db, req) => {
        const record: Record<string, unknown> = { [column]: String(req.params.id) };
        const change = await db.from(table).insert(record);
        if (change.error?.code !== '23505') value(change);
      },
      'member',
      204,
    ),
  );
  community.delete(
    path,
    route(
      async (db, req, uid) =>
        value(await db.from(table).delete().eq(column, req.params.id).eq(owner, uid)),
      'member',
      204,
    ),
  );
}

community.patch(
  '/community/posts/:id',
  route(async (db, req) =>
    value(
      await db
        .from('community_posts')
        .update(postEdit.parse(req.body))
        .eq('id', req.params.id)
        .select(postFields)
        .single(),
    ),
  ),
);
community.delete(
  '/community/posts/:id',
  route(async (db, req) => {
    const post = value(
      await db
        .from('community_posts')
        .delete()
        .eq('id', req.params.id)
        .select('id,author_id,photo_paths')
        .single(),
    );
    if (!post) throw new Error('Post not found.');
    const files = postFiles(post);
    if (!files.length) return { mediaPending: false };
    const result = await db.storage.from('community-photos').remove(files);
    return { mediaPending: !!result.error || (result.data?.length ?? 0) < files.length };
  }),
);
community.post(
  '/community/posts/:id/flags',
  route(
    async (db, req) => {
      const write = await db
        .from('community_flags')
        .insert({ post_id: req.params.id, ...flag.parse(req.body) });
      if (write.error?.code !== '23505') value(write);
    },
    'member',
    204,
  ),
);
community.get(
  '/community/moderation',
  route(async (db) => value(await db.rpc('community_review_queue'))),
);
community.delete(
  '/community/moderation/:id',
  route(
    async (db, req) =>
      value(await db.from('community_flags').delete().eq('id', req.params.id).select('id').single()),
    'member',
    204,
  ),
);
