import { saveAlbum, type Photo } from './media';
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
  return withEventPhotos(user, [photo], ([path]) => save(path));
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
  return saveAlbum('event-photos', user, photos, save);
}
