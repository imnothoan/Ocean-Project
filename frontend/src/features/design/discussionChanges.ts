import type { Comment, CommunityItem, Post } from './data';

// Keep replies at a single visual indent on narrow phones. The parent is still the
// person selected by Reply, including when responding to another reply.
export function discussionThreads(comments: Comment[]) {
  const byId = new Map(comments.map((row) => [row.id, row]));
  const roots: Comment[] = [];
  const replies = new Map<string, Comment[]>();
  const rootOf = new Map<string, string>();
  for (const row of comments) {
    let ancestor = row;
    const path = new Set<string>();
    while (ancestor.parent_id && !rootOf.has(ancestor.id)) {
      const parent = byId.get(ancestor.parent_id);
      if (!parent || path.has(parent.id)) break;
      path.add(ancestor.id);
      ancestor = parent;
    }
    const root = rootOf.get(ancestor.id) || ancestor.id;
    for (const id of path) rootOf.set(id, root);
    rootOf.set(row.id, root);
    if (root === row.id) roots.push(row);
    else {
      const children = replies.get(root) || [];
      children.push(row);
      replies.set(root, children);
    }
  }
  return { byId, roots, replies };
}

type Change =
  | { type: 'repost'; item: CommunityItem }
  | { type: 'like'; liked: boolean }
  | { type: 'comment'; comment: Comment }
  | { type: 'edit'; id: string; body: string }
  | { type: 'delete'; id: string }
  | { type: 'editPost'; fields: Pick<Post, 'body' | 'topic' | 'location' | 'mention'> }
  | { type: 'deletePost' };

export type DiscussionUpdate = { postId: string; change: Change };
export type ApplyDiscussion = (postId: string, change: Change) => void;

// A response may already include a write made while that request was in flight.
// Apply the server's acknowledgement once in the home, group and detail views.
export function updatedFeed(items: CommunityItem[], { postId, change }: DiscussionUpdate) {
  const index = items.findIndex((item) => item.post.id === postId);
  if (change.type === 'repost') return index < 0 ? [change.item, ...items] : items;
  if (index < 0) return items;
  const item = items[index];
  const next = items.slice();
  switch (change.type) {
    case 'like':
      if (item.liked === change.liked) return items;
      next[index] = {
        ...item,
        liked: change.liked,
        likes: Math.max(0, item.likes + (change.liked ? 1 : -1)),
      };
      break;
    case 'comment':
      if (item.comments.some((row) => row.id === change.comment.id)) return items;
      next[index] = { ...item, comments: [change.comment, ...item.comments] };
      break;
    case 'edit':
      next[index] = {
        ...item,
        comments: item.comments.map((row) =>
          row.id === change.id ? { ...row, body: change.body } : row,
        ),
      };
      break;
    case 'delete':
      next[index] = {
        ...item,
        comments: item.comments
          .filter((row) => row.id !== change.id)
          .map((row) => (row.parent_id === change.id ? { ...row, parent_id: null } : row)),
      };
      break;
    case 'editPost':
      next[index] = { ...item, post: { ...item.post, ...change.fields } };
      break;
    case 'deletePost':
      next.splice(index, 1);
      break;
  }
  return next;
}
