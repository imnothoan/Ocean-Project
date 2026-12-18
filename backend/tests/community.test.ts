import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

const app = createApp();
let demo: Record<string, string>, linh: Record<string, string>;
beforeAll(async () => {
  demo = await signIn(app, 'demo@ocean.local');
  linh = await signIn(app, 'linh@ocean.local');
});
afterAll(() => pool.end());

describe('community', () => {
  let postId = '';

  it('allows old and versioned classroom portraits only in the member’s own folder', async () => {
    const setPortrait = (path: string | null) => pool.query(
      'update public.ocean_profiles set demo_avatar_path = $1 where id = $2',
      [path, ids.linh],
    );
    const versioned = `${ids.linh}/demo/avatar-4c33fe5d12a8.jpg`;
    try {
      await setPortrait(`${ids.linh}/demo/avatar.jpg`);
      await setPortrait(versioned);
      for (const invalid of [versioned.replace(ids.linh, ids.demo), versioned + '/extra', versioned.replace('4c33', '../')]) {
        await expect(setPortrait(invalid)).rejects.toMatchObject({ constraint: 'demo_portrait_in_own_folder' });
      }
      const directory = await request(app).get('/api/community/directory').expect(200);
      expect(directory.body.profiles).toContainEqual(expect.objectContaining({ id: ids.linh, demo_avatar_path: versioned }));
    } finally {
      await setPortrait(null);
    }
  });

  it('opens a public author and their post beyond the global feed window', async () => {
    const old = await pool.query(
      "insert into public.community_posts(author_id, body, created_at) values ($1, 'Coastal survey archive', '2001-01-01') returning id",
      [ids.linh],
    );
    const id = old.rows[0].id;
    const recent = await pool.query(
      "insert into public.community_posts(author_id, body) select $1, 'Shore count ' || n from generate_series(1,30) n returning id",
      [ids.demo],
    );
    const createdIds = [id, ...recent.rows.map(row => row.id)];
    try {
      const all = await request(app).get('/api/community/feed').expect(200);
      expect(all.body.some((item: { post: { id: string } }) => item.post.id === id)).toBe(false);
      const author = await request(app).get('/api/community/feed').query({ author: ids.linh }).expect(200);
      expect(author.body.every((item: { post: { author_id: string } }) => item.post.author_id === ids.linh)).toBe(true);
      expect(author.body).toContainEqual(expect.objectContaining({ post: expect.objectContaining({ id }) }));
      const detail = await request(app).get('/api/community/feed').query({ post: id }).expect(200);
      expect(detail.body.map((item: { post: { id: string } }) => item.post.id)).toEqual([id]);
      await request(app).get('/api/community/feed').query({ author: 'unknown' }).expect(400);
      const path = `/api/community/members/${ids.demo}/activity`;
      const first = (await request(app).get(path).expect(200)).body;
      expect(first.posts).toHaveLength(12);
      expect(first.total).toBeGreaterThanOrEqual(30);
      expect(first.standing).toBeNull();
      const boundary = first.posts.at(-1).id;
      expect(createdIds).toContain(boundary);
      await pool.query('delete from public.community_posts where id = $1', [boundary]);
      const newer = await pool.query(
        "insert into public.community_posts(author_id, body) values ($1, 'Just published') returning id", [ids.demo],
      );
      createdIds.push(newer.rows[0].id);
      const collected = [...first.posts];
      let page = first;
      while (page.hasMore) {
        const last = page.posts.at(-1);
        page = (await request(app).get(path).query({ before: last.created_at, afterId: last.id }).expect(200)).body;
        collected.push(...page.posts);
      }
      const idsFound = collected.map((row: { id: string }) => row.id);
      expect(new Set(idsFound).size).toBe(first.total);
      expect(idsFound).not.toContain(newer.rows[0].id);
      expect(idsFound).toEqual(expect.arrayContaining(recent.rows.map(row => row.id)));
      await request(app).get(path).query({ before: first.posts[0].created_at }).expect(400);
    } finally {
      await pool.query('delete from public.community_posts where id = any($1::uuid[])', [createdIds]);
    }
  });

  it('publishes a post and shows it first in the feed with its author', async () => {
    const created = await request(app).post('/api/community/posts').set(demo).send({ body: 'Dọn biển sáng nay vui quá', topic: 'Beach cleanup' });
    expect(created.status).toBe(201);
    postId = created.body.id;
    const feed = await request(app).get('/api/community/feed');
    expect(feed.body[0].post.id).toBe(postId);
    expect(feed.body[0].profile.display_name).toBe('Demo Member');
    expect(feed.body.some((i: { publisher?: object }) => i.publisher)).toBe(true);
    await request(app).post('/api/community/posts').send({ body: 'Guest post' }).expect(401);
  });

  it('likes once per member, comments and counts daily support', async () => {
    await request(app).put(`/api/community/posts/${postId}/like`).set(linh).expect(204);
    await request(app).put(`/api/community/posts/${postId}/like`).set(linh).expect(204);
    await request(app).post(`/api/community/posts/${postId}/comments`).set(linh).send({ body: 'Tuyệt!' }).expect(201);
    const feed = await request(app).get('/api/community/feed').set(linh);
    const item = feed.body.find((i: { post: { id: string } }) => i.post.id === postId);
    expect(item).toMatchObject({ likes: 1, liked: true });
    expect(item.comments[0].body).toBe('Tuyệt!');
    const since = new Date(Date.now() - 3600_000).toISOString();
    const supported = await request(app).get(`/api/community/supported?since=${encodeURIComponent(since)}`).set(linh);
    expect(supported.body.count).toBe(1);
    await request(app).delete(`/api/community/posts/${postId}/like`).set(linh).expect(204);
    const count = await request(app).get('/api/community/posts/mine/count').set(demo);
    expect(count.body.count).toBeGreaterThanOrEqual(2);
  });

  it('likes and replies to partner field notes', async () => {
    const feed = await request(app).get('/api/community/feed');
    const note = feed.body.find((i: { publisher?: object }) => i.publisher);
    await request(app).put(`/api/community/notes/${note.post.id}/like`).set(demo).expect(204);
    await request(app).post(`/api/community/notes/${note.post.id}/comments`).set(demo).send({ body: 'Cảm ơn nhóm' }).expect(201);
    await request(app).put(`/api/community/other/${note.post.id}/like`).set(demo).expect(400);
  });

  it('follows members and joins groups', async () => {
    await request(app).put(`/api/community/follows/${ids.linh}`).set(demo).expect(204);
    const dir = await request(app).get('/api/community/directory').set(demo);
    expect(dir.body.followed).toContain(ids.linh);
    const group = dir.body.groups[0].id;
    await request(app).put(`/api/community/groups/${group}/membership`).set(demo).expect(204);
    const after = await request(app).get('/api/community/directory').set(demo);
    expect(after.body.members.some((m: { group_id: string; user_id: string }) => m.group_id === group && m.user_id === ids.demo)).toBe(true);
    await request(app).delete(`/api/community/groups/${group}/membership`).set(demo).expect(204);
    await request(app).delete(`/api/community/follows/${ids.linh}`).set(demo).expect(204);
  });

  it('edits the own profile and keeps handles unique', async () => {
    const saved = await request(app).put('/api/profiles/me').set(demo).send({ display_name: 'Demo', handle: 'demo_member', bio: 'Hi' });
    expect(saved.body.display_name).toBe('Demo');
    const taken = await request(app).put('/api/profiles/me').set(linh).send({ display_name: 'Linh', handle: 'demo_member' });
    expect(taken.status).toBe(409);
    const ranking = await request(app).put('/api/profiles/me/ranking').set(demo).send({ public_ranking: false });
    expect(ranking.body.public_ranking).toBe(false);
    await request(app).put('/api/profiles/me').set(demo).send({ display_name: 'Demo Member', handle: 'demo_member', bio: 'Thích dọn biển cuối tuần.' });
    await request(app).put('/api/profiles/me/ranking').set(demo).send({ public_ranking: true });
  });
});
