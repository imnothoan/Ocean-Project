import { useEffect, useMemo, useState } from 'react';
import { readAvatar } from '../../lib/storage';
import { useLiveData } from './live';

// Only the people in this roster/chat are requested. Keep previews in this
// screen's memory and discard them when the viewer or permissions change.
export function useMemberAvatars(ids: string[]) {
  const { c, data } = useLiveData();
  const viewer = c.user?.id;
  const role = c.user?.app_metadata?.role;
  const key = [...new Set(ids)].sort().join(',');
  const cache = useMemo(() => new Map<string, Promise<string>>(), [viewer, role, c.values.eventId]);
  const [state, setState] = useState<{ cache: typeof cache; urls: Record<string, string> }>();
  useEffect(() => {
    if (!viewer || !key) return;
    let live = true;
    const wanted = key.split(',');
    const urls: Record<string, string> = {};
    let next = 0;
    // Limit outstanding private reads and show each photo as soon as it
    // arrives, even if another member's download is slow or inaccessible.
    async function worker() {
      while (live && next < wanted.length) {
        const id = wanted[next++];
        const pending = (id === viewer && data.avatarUrl)
          ? Promise.resolve(data.avatarUrl)
          : cache.get(id) ?? readAvatar(id);
        cache.set(id, pending);
        const uri = await pending.catch(() => {
          cache.delete(id);
          return '';
        });
        if (live && uri) {
          urls[id] = uri;
          setState({ cache, urls: { ...urls } });
        }
      }
    }
    for (let i = 0; i < Math.min(3, wanted.length); i++) void worker();
    return () => { live = false; };
  }, [key, cache, viewer, data.avatarUrl]);
  return state?.cache === cache && key ? state.urls : {};
}
