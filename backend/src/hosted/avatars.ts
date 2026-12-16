import { downloadPrivate, url } from './client.js';
import { avatarCache } from '../modules/storage/avatarCache.js';
import { forgetAvatar, hasAvatar, privatePreview } from '../modules/storage/previews.js';

const pending = new Map<string, { uid: string; read: Promise<{ uri: string }> }>();
const cacheFor = (uid: string) =>
  avatarCache(process.env.OCEAN_AVATAR_CACHE_DIR, process.env.JWT_SECRET, url, uid);

export async function prepareAvatar(uid: string, token: string) {
  // When a conditional read is possible the normal request is already
  // small. Don't make a second Storage round trip in the background.
  if (!hasAvatar(uid) && !await cacheFor(uid)?.read()) await ownAvatar(uid, token);
}

// Sign-in and the first profile read can overlap. Join only an in-flight
// Storage request under the exact same session, never a past access decision.
export function ownAvatar(uid: string, token: string) {
  const active = pending.get(token);
  if (active?.uid === uid) return active.read;
  const path = uid + '/avatar';
  const read = privatePreview(uid, 'avatar', path,
    etag => downloadPrivate(token, 'profile-photos', path, etag), cacheFor(uid));
  pending.set(token, { uid, read });
  const done = () => { if (pending.get(token)?.read === read) pending.delete(token); };
  void read.then(done, done);
  return read;
}

export async function invalidateAvatar(uid: string) {
  for (const [token, request] of pending) if (request.uid === uid) pending.delete(token);
  forgetAvatar(uid);
  await cacheFor(uid)?.clear();
}
