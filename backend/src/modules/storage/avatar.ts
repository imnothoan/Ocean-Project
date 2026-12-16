import sharp from 'sharp';
import { HttpError } from '../../middleware/errors.js';

// No originals, signatures or access tokens are cached. A matching version
// is usable only after Storage has checked this viewer's permission again.
const previews = new Map<string, { etag: string; uri: string }>();

export async function avatarPreview(input: Buffer) {
  // Only decode the raster formats allowed by profile-photos. A bogus file
  // must not stop the rest of the profile from being displayed or saved.
  if (input.length > 10 * 1024 * 1024 ||
      !(input.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
        input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
        (input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP'))) return '';
  try {
    const bytes = await sharp(input, { limitInputPixels: 64_000_000 })
      .autoOrient()
      .resize(256, 256, { fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
    return 'data:image/webp;base64,' + bytes.toString('base64');
  } catch {
    return '';
  }
}

// A cached thumbnail never substitutes for an authenticated read. A different
// viewer, a changed file, or revoked access cannot reuse the previous response.
export async function privateAvatar(viewer: string, owner: string, load: (etag?: string) => Promise<Response>) {
  const key = viewer + '/' + owner;
  const previous = previews.get(key);
  const response = await load(previous?.etag);
  if (response.status === 304 && previous) return { uri: previous.uri };
  if (!response.ok) {
    previews.delete(key);
    // Storage returns 400/404 for both absent and inaccessible objects.
    if ([400, 403, 404].includes(response.status)) return { uri: '' };
    throw new HttpError(response.status === 401 ? 401 : 502, 'Photo unavailable.',
      response.status === 401 ? 'session_expired' : 'avatar_unavailable');
  }
  const etag = response.headers.get('etag');
  if (previous && previous.etag === etag) {
    await response.body?.cancel();
    return { uri: previous.uri };
  }
  const uri = await avatarPreview(Buffer.from(await response.arrayBuffer()));
  if (uri && etag) {
    if (previews.size >= 64) previews.delete(previews.keys().next().value!);
    previews.set(key, { etag, uri });
  }
  return { uri };
}
