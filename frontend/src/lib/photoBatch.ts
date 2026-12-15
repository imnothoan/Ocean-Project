// Two transfers can overlap without decoding a whole album on a phone.
// Wait for the other upload to settle before a caller removes partial uploads.
export async function uploadBatch<T, R>(photos: readonly T[], upload: (photo: T, index: number) => Promise<R>) {
  const results: R[] = [];
  let next = 0;
  let failed = false;
  async function worker() {
    while (!failed && next < photos.length) {
      const index = next++;
      try {
        results[index] = await upload(photos[index], index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }
  const workers = await Promise.allSettled([worker(), worker()]);
  for (const worker of workers) if (worker.status === 'rejected') throw worker.reason;
  return results;
}

export type Photo = { uri: string; mime: string; width?: number; height?: number };

export function jpegBounds(photo: Photo, avatar: boolean) {
  // Leave transparency, animated formats and already-small photos untouched.
  const side = avatar ? 512 : 1920;
  if (photo.mime !== 'image/jpeg' || Math.max(photo.width ?? 0, photo.height ?? 0) <= side) return;
  return { maxWidth: side, maxHeight: side };
}
