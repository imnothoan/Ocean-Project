import { useEffect, useMemo, useReducer } from 'react';
import { imageQueue } from '../../lib/imageQueue';
import { readAvatar } from '../../lib/storage';
import { useLiveData } from './live';

// The event roster, chat and report thumbnails share a small transfer limit.
// Keep results only for this screen, viewer and event.
export function useMemberAvatars(ids: string[]) {
  const { c, data } = useLiveData();
  const viewer = c.user?.id;
  const role = c.user?.app_metadata?.role;
  const key = [...new Set(ids)].join(',');
  const cache = useMemo(() => new Map<string, string>(), [viewer, role, c.values.eventId]);
  const [revision, redraw] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (!viewer) return;
    const wanted = new Set(key ? key.split(',') : []);
    for (const id of cache.keys()) if (!wanted.has(id)) cache.delete(id);
    const controller = new AbortController();
    const { signal } = controller;
    let flush: ReturnType<typeof setTimeout> | undefined;
    // Prioritize the first visible names. Coalesce a burst of photo arrivals
    // without making the first visible photo wait for the slowest member.
    for (const id of wanted) {
      if (id === viewer || cache.has(id)) continue;
      void imageQueue.run(signal, () => readAvatar(id, signal)).then(uri => {
        if (signal.aborted || uri === undefined) return;
        cache.set(id, uri);
        if (uri && !flush) flush = setTimeout(() => {
          flush = undefined;
          redraw();
        }, 20);
      }).catch(() => { /* Retain initials and retry when the roster changes. */ });
    }
    return () => {
      controller.abort();
      if (flush) clearTimeout(flush);
    };
  }, [key, cache, viewer]);
  return useMemo(() => {
    const urls: Record<string, string> = {};
    if (viewer && key) {
      for (const id of key.split(',')) {
        const uri = id === viewer ? data.avatarUrl : cache.get(id);
        if (uri) urls[id] = uri;
      }
    }
    return urls;
  }, [key, cache, viewer, data.avatarUrl, revision]);
}
