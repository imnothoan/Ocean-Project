import * as Picker from 'expo-image-picker';
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { api } from '../../lib/api';
import { openPhoto, storage } from '../../lib/storage';
import { photoBounds, uploadBatch, type Photo } from '../../lib/photoBatch';
import type { Post } from './data';

export type { Photo };
export async function pickPhoto(camera: boolean): Promise<Photo | null> {
  return (await pickPhotos(camera, 1))[0] ?? null;
}
export async function pickPhotos(camera: boolean, limit: number, total = limit): Promise<Photo[]> {
  if (limit < 1) return [];
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw new Error('Cho phép sử dụng camera hoặc chọn ảnh từ thư viện.');
  const options: Picker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.9,
    preferredAssetRepresentationMode: Picker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  };
  const response = camera
    ? await Picker.launchCameraAsync(options)
    : await Picker.launchImageLibraryAsync({
        ...options,
        allowsMultipleSelection: limit > 1,
        selectionLimit: limit,
        orderedSelection: limit > 1,
      });
  if (response.canceled) return [];
  if (response.assets.length > limit) throw new Error(total === 4 ? 'Tối đa 4 ảnh.' : 'Tối đa ' + total + ' ảnh.');
  return response.assets.map((photo) => {
    const mime = photo.mimeType || (/\.png$/i.test(photo.uri) ? 'image/png' : 'image/jpeg');
    if (!['image/jpeg', 'image/webp', 'image/png'].includes(mime))
      throw new Error('Chọn ảnh JPEG, PNG hoặc WebP.');
    if (photo.fileSize && photo.fileSize > 10 * 1024 * 1024)
      throw new Error('Mỗi ảnh cần nhỏ hơn 10 MB.');
    return { uri: photo.uri, mime, width: photo.width, height: photo.height };
  });
}
// Only shared photos and avatars pass through this step. Report evidence
// goes directly from the picker to storage, without an extra encode.
async function downsample(photo: Photo, avatar: boolean) {
  const bounds = photoBounds(photo, avatar);
  if (!bounds || Platform.OS === 'web') return;
  const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
  const context = ImageManipulator.manipulate(photo.uri, bounds);
  try {
    const image = await context.renderAsync();
    try {
      const format = photo.mime === 'image/png' ? SaveFormat.PNG : SaveFormat.JPEG;
      const output = await image.saveAsync({ format, compress: 0.84 });
      if (output.uri !== photo.uri) return new File(output.uri);
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export async function uploadPhoto(bucket: string, path: string, photo: Photo, original: Blob | File) {
  const avatar = bucket === 'profile-photos';
  const copy = await downsample(photo, avatar).catch(() => undefined);
  try {
    const size = copy?.size ?? 0;
    const body = copy && size > 0 && size < original.size ? copy : original;
    return await storage.from(bucket).upload(path, body, { contentType: photo.mime, upsert: avatar });
  } finally {
    // A cache cleanup failure must never turn a successful POST into a retry.
    try { copy?.delete(); } catch { /* The OS can also evict this temporary file. */ }
  }
}

export async function saveAlbum<T>(
  bucket: 'event-photos' | 'community-photos',
  prefix: string,
  photos: Photo[],
  save: (paths: string[]) => Promise<T>,
) {
  const uploaded: string[] = [];
  try {
    const paths = await uploadBatch(photos, async (photo, index) => {
      const file = await openPhoto(photo.uri);
      if (!file.size || file.size > 10485760) throw new Error('Kích thước ảnh không hợp lệ.');
      const path = prefix + '/' + randomUUID() + '.' + photo.mime.split('/')[1];
      const { error } = await uploadPhoto(bucket, path, photo, file);
      if (error) throw error;
      uploaded[index] = path;
      return path;
    });
    return await save(paths);
  } catch (error) {
    const paths = uploaded.filter(Boolean);
    if (paths.length) {
      const cleanup = await storage.from(bucket).remove(paths);
      if (cleanup.error) throw new Error('Chưa thể dọn ảnh. ' + cleanup.error.message);
    }
    throw error;
  }
}

export async function publishPost(
  userId: string,
  body: string,
  topic: string,
  location: string,
  mention: string,
  photos: Photo[],
  groupId?: string,
) {
  if (body.trim().length < 3 || body.trim().length > 2000)
    throw new Error('Bài viết cần từ 3 đến 2.000 ký tự.');
  const id = randomUUID();
  return saveAlbum('community-photos', userId + '/' + id, photos, async (uploaded) => {
    const { data, error } = await api.post<Post>('/api/community/posts', {
      id,
      body: body.trim(),
      topic,
      location,
      mention,
      photo_paths: uploaded,
      group_id: groupId || null,
    });
    if (error) throw error;
    return data;
  });
}
