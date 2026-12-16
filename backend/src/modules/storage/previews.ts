import sharp from 'sharp';
import { HttpError } from '../../middleware/errors.js';
import type { avatarCache, Preview } from './avatarCache.js';

const limit = 10 * 1024 * 1024;
const sizes = { avatar: 256, evidence: 360, card: 1080 };

function rasterType(input: Buffer) {
  if (input.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return 'image/jpeg';
  if (input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
}

// Preserve the aspect ratio of the original evidence and public photos.
// The existing cover/contain views on the phone still do the final framing.
async function scale(input: Buffer, kind: keyof typeof sizes) {
  if (input.length > limit || !rasterType(input)) return;
  try {
    const image = sharp(input, { limitInputPixels: 64_000_000 });
    if (kind === 'card' && ((await image.metadata()).pages ?? 1) > 1) return;
    return await image.autoOrient()
      .resize(sizes[kind], sizes[kind], { fit: kind === 'avatar' ? 'cover' : 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    // A malformed image should not stop a profile or album from loading.
    return;
  }
}

type PrivateKind = 'avatar' | 'evidence';
export async function privateImage(input: Buffer, kind: PrivateKind) {
  const bytes = await scale(input, kind);
  return bytes ? 'data:image/webp;base64,' + bytes.toString('base64') : '';
}

// A cached private thumbnail never substitutes for an authenticated read.
// An ETag is usable only after Storage has checked the same viewer and object.
const previews = new Map<string, Preview>();

function remember(key: string, value: Preview) {
  previews.delete(key);
  if (previews.size >= 64) previews.delete(previews.keys().next().value!);
  previews.set(key, value);
}

export async function privatePreview(
  viewer: string, kind: PrivateKind, path: string, load: (etag?: string) => Promise<Response>,
  cache?: ReturnType<typeof avatarCache>,
) {
  const key = [viewer, kind, path].join('/');
  const disk = kind === 'avatar' && path === viewer + '/avatar' ? cache : undefined;
  const previous = previews.get(key) ?? await disk?.read();
  const response = await load(previous?.etag);
  if (response.status === 304 && previous) {
    remember(key, previous);
    return { uri: previous.uri };
  }
  if (!response.ok) {
    previews.delete(key);
    await response.body?.cancel();
    if ([400, 403, 404].includes(response.status)) {
      if (previous) await disk?.clear();
      return { uri: '' };
    }
    throw new HttpError(response.status === 401 ? 401 : 502, 'Photo unavailable.',
      response.status === 401 ? 'session_expired' : 'photo_unavailable');
  }
  const etag = response.headers.get('etag');
  if (previous && previous.etag === etag) {
    await response.body?.cancel();
    remember(key, previous);
    return { uri: previous.uri };
  }
  const uri = await privateImage(Buffer.from(await response.arrayBuffer()), kind);
  if (uri && etag) {
    remember(key, { etag, uri });
    await disk?.write({ etag, uri });
  } else if (previous) {
    previews.delete(key);
    await disk?.clear();
  }
  return { uri };
}

export function forgetAvatar(uid: string) {
  previews.delete([uid, 'avatar', uid, 'avatar'].join('/'));
}

export function hasAvatar(uid: string) {
  return previews.has([uid, 'avatar', uid, 'avatar'].join('/'));
}

export function isPublicAlbum(bucket: string) {
  return bucket === 'event-photos' || bucket === 'community-photos';
}

type Card = { bytes: Buffer; type: string };
export async function cardImage(input: Buffer): Promise<Card> {
  const type = rasterType(input);
  if (!type || input.length > limit) throw new HttpError(415, 'Invalid photo.');
  const preview = input.length > 64 * 1024 && await scale(input, 'card');
  return preview && preview.length < input.length
    ? { bytes: preview, type: 'image/webp' }
    : { bytes: input, type };
}

// Only anonymous, publicly served photos enter this cache. Bound it to
// 48 x 256 KiB, and never keep a failed request or an oversized original.
const cards = new Map<string, { read: Promise<Card>; expires: number }>();
export function forgetCard(bucket: string, path: string) {
  cards.delete(bucket + '/' + path);
}

export function publicCard(bucket: string, path: string, fetchPublic: () => Promise<Buffer>) {
  if (!isPublicAlbum(bucket)) throw new HttpError(403, 'Not a public album.');
  const key = bucket + '/' + path;
  const cached = cards.get(key);
  if (cached && cached.expires > Date.now()) return cached.read;
  const read = fetchPublic().then(cardImage);
  if (cards.size >= 48) cards.delete(cards.keys().next().value!);
  cards.set(key, { read, expires: Date.now() + 300_000 });
  const drop = () => { if (cards.get(key)?.read === read) cards.delete(key); };
  void read.then(card => { if (card.bytes.length > 256 * 1024) drop(); }, drop);
  return read;
}
