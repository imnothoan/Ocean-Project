import { randomUUID } from 'expo-crypto';
import { fileBytes, type Photo } from './media';
import { result } from './workflow';
import { storage } from '../../lib/storage';

export function eventPhotoUrl(path?: string | null) {
  return path ? storage.from('event-photos').getPublicUrl(path).data.publicUrl : '';
}

export async function withEventPhoto<T>(
  user: string,
  photo: Photo | undefined,
  save: (path: string | null) => Promise<T>,
): Promise<T> {
  if (!photo) return save(null);
  const bytes = await fileBytes(photo.uri);
  if (!bytes.byteLength || bytes.byteLength > 10485760) throw new Error('Ảnh cần nhỏ hơn 10 MB.');
  const path = user + '/' + randomUUID() + '.' + photo.mime.split('/')[1];
  const bucket = storage.from('event-photos');
  result(await bucket.upload(path, bytes, { contentType: photo.mime }));
  try {
    return await save(path);
  } catch (err) {
    result(await bucket.remove([path]));
    throw err;
  }
}

// Every photo of a recap, including recaps saved with a single photo_path.
export function recapPhotoPaths(recap?: { photo_paths?: string[] | null; photo_path?: string | null } | null) {
  if (recap?.photo_paths?.length) return recap.photo_paths;
  return recap?.photo_path ? [recap.photo_path] : [];
}

// Uploads each photo, then saves; if anything fails the uploads are removed again.
export async function withEventPhotos<T>(
  user: string,
  photos: Photo[],
  save: (paths: string[]) => Promise<T>,
): Promise<T> {
  const bucket = storage.from('event-photos');
  const uploaded: string[] = [];
  try {
    for (const photo of photos) {
      const bytes = await fileBytes(photo.uri);
      if (!bytes.byteLength || bytes.byteLength > 10485760) throw new Error('Ảnh cần nhỏ hơn 10 MB.');
      const path = user + '/' + randomUUID() + '.' + photo.mime.split('/')[1];
      result(await bucket.upload(path, bytes, { contentType: photo.mime }));
      uploaded.push(path);
    }
    return await save(uploaded);
  } catch (err) {
    if (uploaded.length) await bucket.remove(uploaded).catch(() => undefined);
    throw err;
  }
}
