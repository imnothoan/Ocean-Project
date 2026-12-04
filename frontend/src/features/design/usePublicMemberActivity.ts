import { useEffect, useState } from 'react';
import { api, qs } from '../../lib/api';
import type { Post } from './data';

type PublicPost = Pick<Post, 'id' | 'body' | 'topic' | 'location' | 'photo_paths' | 'created_at'>;
type Standing = { points: number; place: number };
type Page = { posts: PublicPost[]; hasMore: boolean; total?: number; standing?: Standing | null };
type Request = { key: string; before?: string; afterId?: string };
type Activity = Page & { key: string; status: 'loading' | 'ready' | 'error' };

export function usePublicMemberActivity(memberId: string | undefined, viewerId: string | undefined, visible: boolean) {
  const key = (viewerId ?? 'guest') + '/' + (memberId ?? '');
  const [request, setRequest] = useState<Request>();
  const [activity, setActivity] = useState<Activity>();
  useEffect(() => {
    setRequest(visible && memberId ? { key } : undefined);
  }, [key, memberId, visible]);

  useEffect(() => {
    if (!memberId || !request || request.key !== key) return;
    let current = true;
    const empty: Activity = { key, posts: [], hasMore: false, status: 'loading' };
    setActivity(old => old?.key === key ? { ...old, status: 'loading' } : empty);
    const query = qs({ before: request.before, afterId: request.afterId });
    api.get<Page>(`/api/community/members/${memberId}/activity${query}`).then(({ data, error }) => {
      if (!current) return;
      setActivity(old => {
        const previous = old?.key === key ? old : empty;
        if (error || !data) return { ...previous, status: 'error' };
        if (!request.before) {
          // Returning from a post refreshes rank and totals while preserving the
          // expanded list when the first page still represents the same posts.
          const keepEarlier = previous.total === data.total && previous.posts.length > data.posts.length &&
            data.posts.every((post, index) => post.id === previous.posts[index]?.id);
          return { key, ...data, posts: keepEarlier ? [...data.posts, ...previous.posts.slice(data.posts.length)] : data.posts,
            hasMore: keepEarlier ? previous.hasMore : data.hasMore, status: 'ready' };
        }
        const seen = new Set(previous.posts.map(post => post.id));
        return { ...previous, posts: [...previous.posts, ...data.posts.filter(post => !seen.has(post.id))],
          hasMore: data.hasMore, status: 'ready' };
      });
    });
    return () => { current = false; };
  }, [memberId, key, request]);

  const data = activity?.key === key ? activity : undefined;
  function more() {
    const last = data?.posts.at(-1);
    if (data?.status === 'ready' && data.hasMore && last) {
      setRequest({ key, before: last.created_at, afterId: last.id });
    }
  }
  function retry() {
    setRequest(old => old?.key === key ? { ...old } : { key });
  }
  return { data, more, retry };
}
