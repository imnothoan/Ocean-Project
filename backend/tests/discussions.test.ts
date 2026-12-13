import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool, asUser } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

const app = createApp();
const client = request(app);
const base = '/api/community';
let member: Record<string, string>, peer: typeof member, admin: typeof member;
beforeAll(async () => {
  [member, peer, admin] = await Promise.all(
    ['demo', 'linh', 'admin'].map((name) => signIn(app, name + '@ocean.local')),
  );
});
afterAll(() => pool.end());

describe('community discussions', () => {
  it('scopes posts to joined groups and protects authorship', async () => {
    const group = 'refill-workshop';
    const membership = base + '/groups/' + group + '/membership';
    const post = { body: 'Public refill station on the beach', group_id: group };
    await client.delete(membership).set(peer).expect(204);
    await client
      .post(base + '/posts')
      .set(peer)
      .send(post)
      .expect(403);
    await client.put(membership).set(peer).expect(204);
    const {
      body: { id },
    } = await client
      .post(base + '/posts')
      .set(peer)
      .send(post)
      .expect(201);
    const path = base + '/posts/' + id;
    const edit = {
      body: 'A refill station on the promenade',
      topic: 'Zero waste',
      location: 'Coast',
      mention: '',
    };
    await client.patch(path).set(member).send(edit).expect(404);
    await client
      .patch(path)
      .set(peer)
      .send({ ...edit, author_id: ids.demo })
      .expect(400);
    await client.patch(path).set(peer).send(edit).expect(200);
    const list = await client
      .get(base + '/feed')
      .query({ group })
      .expect(200);
    expect(list.body.find((x: any) => x.post.id === id).post.body).toBe(edit.body);
    const other = await client
      .get(base + '/feed')
      .query({ group: 'ocean-guardians' })
      .expect(200);
    expect(other.body.find((x: any) => x.post.id === id)).toBeUndefined();
    await client.delete(path).set(member).expect(404);
    await client.delete(path).set(peer).expect(200);
    await client.delete(membership).set(peer).expect(204);
  });
  it.each(['posts', 'notes'])(
    'keeps replies on the same thread in %s and protects other authors',
    async (kind) => {
      const list = (await client.get(base + '/feed').expect(200)).body.filter(
        (item: any) => Boolean(item.article) === (kind === 'notes'),
      );
      const id = list[0].post.id;
      const path = base + '/' + kind + '/' + id + '/comments';
      const parent = (await client.post(path).set(member).send({ body: 'Which beach?' }).expect(201))
        .body;
      const reply = { body: 'My Khe', parent_id: parent.id };
      const { body: child } = await client.post(path).set(peer).send(reply).expect(201);
      expect(child.parent_id).toBe(parent.id);
      await client
        .post(base + '/' + kind + '/' + list[1].post.id + '/comments')
        .set(peer)
        .send(reply)
        .expect(400);
      await client
        .patch(path + '/' + parent.id)
        .set(peer)
        .send({ body: 'No' })
        .expect(404);
      await client
        .delete(path + '/' + parent.id)
        .set(peer)
        .expect(404);
      await client
        .patch(path + '/' + parent.id)
        .set(member)
        .send({ body: 'Where?' })
        .expect(200);
      await client
        .delete(path + '/' + parent.id)
        .set(member)
        .expect(204);
      const item = (
        await client
          .get(base + '/feed')
          .query({ post: id })
          .expect(200)
      ).body[0];
      expect(item.comments.find((c: any) => c.id === child.id)).toMatchObject({
        body: 'My Khe',
        parent_id: null,
      });
      await client
        .delete(path + '/' + child.id)
        .set(peer)
        .expect(204);
    },
  );
  it('keeps the moderation queue private and distinguishes dismissal from deletion', async () => {
    const {
      body: { id },
    } = await client
      .post(base + '/posts')
      .set(member)
      .send({ body: 'Check the cleanup point' })
      .expect(201);
    const path = base + '/posts/' + id;
    const queue = base + '/moderation';
    await client
      .post(path + '/flags')
      .send({ reason: 'spam' })
      .expect(401);
    await client
      .post(path + '/flags')
      .set(member)
      .send({ reason: 'spam' })
      .expect(403);
    for (let i = 0; i < 2; i++)
      await client
        .post(path + '/flags')
        .set(peer)
        .send({ reason: 'spam' })
        .expect(204);
    await client.get(queue).set(peer).expect(403);
    expect(
      (await asUser({ id: ids.linh }, (db) => db.query('select id from public.community_flags')))
        .rowCount,
    ).toBe(0);
    const { body: flags } = await client.get(queue).set(admin).expect(200);
    expect(flags).toHaveLength(1);
    expect(flags[0]).not.toHaveProperty('reporter_id');
    await client
      .delete(queue + '/' + flags[0].id)
      .set(admin)
      .expect(204);
    await client
      .post(path + '/flags')
      .set(peer)
      .send({ reason: 'unsafe' })
      .expect(204);
    await client.delete(path).set(admin).expect(200);
    expect((await client.get(queue).set(admin)).body).toEqual([]);
    expect((await client.get(base + '/feed').query({ post: id })).body).toEqual([]);
  });
});
