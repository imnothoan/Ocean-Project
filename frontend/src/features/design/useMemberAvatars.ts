import { useEffect, useState } from 'react';
import { storage } from '../../lib/storage';

const cache = new Map<string, { url: string; until: number }>();

// Signed URLs of profile photos for event teammates. Members without a photo are left out.
export function useMemberAvatars(ids: string[]) {
  const key = [...new Set(ids)].sort().join(',');
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const wanted = key ? key.split(',') : [];
    const now = Date.now();
    const known = (id: string) => {
      const hit = cache.get(id);
      return hit && hit.until > now ? hit : undefined;
    };
    const publish = () =>
      live &&
      setUrls(Object.fromEntries(wanted.flatMap((id) => (known(id)?.url ? [[id, known(id)!.url]] : []))));
    publish();
    const missing = wanted.filter((id) => !known(id));
    if (!missing.length) return;
    Promise.all(
      missing.map(async (id) => {
        try {
          const { data } = await storage.from('profile-photos').createSignedUrl(id + '/avatar', 3600);
          cache.set(id, { url: data?.signedUrl ?? '', until: now + (data?.signedUrl ? 3300_000 : 120_000) });
        } catch {
          cache.set(id, { url: '', until: now + 120_000 });
        }
      }),
    ).then(publish);
    return () => {
      live = false;
    };
  }, [key]);
  return urls;
}
