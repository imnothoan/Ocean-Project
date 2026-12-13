import { describe, expect, it } from 'vitest';
import type { CommunityItem } from '../src/features/design/data';
import {
  discussionThreads,
  updatedFeed,
  type DiscussionUpdate,
} from '../src/features/design/discussionChanges';

const thread: CommunityItem = {
  post: {
    id: 'coast',
    author_id: 'a',
    body: 'At the pier',
    created_at: '2026-11-09',
    location: '',
    topic: 'Beach cleanup',
    mention: '',
  },
  profile: null,
  likes: 0,
  liked: false,
  comments: [{ id: 'a', author_id: 'b', body: 'Where?', created_at: '2026-11-10' }],
};
const other = { ...thread, post: { ...thread.post, id: 'reef' } };

describe('reconciling community writes with a pending feed read', () => {
  it('does not inflate the count if a read already included the like', () => {
    const change: DiscussionUpdate = { postId: 'coast', change: { type: 'like', liked: true } };
    const next = updatedFeed([thread, other], change);
    expect(next[0].likes).toBe(1);
    expect(next[1]).toBe(other);
    expect(updatedFeed(next, change)).toBe(next);
    expect(updatedFeed(next, { postId: 'coast', change: { type: 'like', liked: false } })).toEqual([
      thread,
      other,
    ]);
  });

  it('keeps replies after a parent is removed and replays acknowledgements only once', () => {
    const comment = {
      id: 'b',
      body: 'North gate',
      parent_id: 'a',
      author_id: 'c',
      created_at: '2026-11-11',
    };
    const updates: DiscussionUpdate[] = [
      { postId: 'coast', change: { type: 'comment', comment } },
      { postId: 'coast', change: { type: 'edit', id: 'b', body: 'South gate' } },
      { postId: 'coast', change: { type: 'delete', id: 'a' } },
    ];
    const next = updates.reduce(updatedFeed, [thread]);
    expect(next[0].comments).toEqual([{ ...comment, parent_id: null, body: 'South gate' }]);
    expect(updates.reduce(updatedFeed, next)).toEqual(next);
  });

  it('groups replies to replies while preserving the intended recipient', () => {
    const root = thread.comments[0];
    const child = { ...root, id: 'b', parent_id: root.id };
    const nested = { ...child, id: 'c', parent_id: child.id };
    const rows = discussionThreads([nested, child, root]);
    expect(rows.roots).toEqual([root]);
    expect(rows.replies.get(root.id)).toEqual([nested, child]);
    expect(rows.byId.get(nested.parent_id)).toBe(child);
    const orphaned = discussionThreads([nested, child]);
    expect(orphaned.roots).toEqual([child]);
    expect(orphaned.replies.get(child.id)).toEqual([nested]);
  });

  it('does not introduce posts into unrelated group feeds', () => {
    const update: DiscussionUpdate = { postId: 'coast', change: { type: 'deletePost' } };
    expect(updatedFeed([thread, other], update)).toEqual([other]);
    expect(updatedFeed([other], update)).toEqual([other]);
  });
});
