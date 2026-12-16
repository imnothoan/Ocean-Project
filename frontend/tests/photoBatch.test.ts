import { describe, expect, it } from 'vitest';
import { photoBounds, uploadBatch } from '../src/lib/photoBatch';

describe('phone photos', () => {
  it('bounds shared JPEGs and static avatars without converting PNG albums or WebP', () => {
    const portrait = { uri: 'photo.jpg', mime: 'image/jpeg', width: 1500, height: 3000 };
    expect(photoBounds(portrait, false)).toEqual({ maxWidth: 1920, maxHeight: 1920 });
    expect(photoBounds({ ...portrait, height: 300 }, true)).toEqual({ maxWidth: 512, maxHeight: 512 });
    expect(photoBounds({ ...portrait, height: 300 }, false)).toBeUndefined();
    expect(photoBounds({ ...portrait, mime: 'image/png' }, true)).toEqual({ maxWidth: 512, maxHeight: 512 });
    expect(photoBounds({ ...portrait, mime: 'image/png' }, false)).toBeUndefined();
    expect(photoBounds({ ...portrait, mime: 'image/webp' }, true)).toBeUndefined();
  });

  it('overlaps at most two transfers and returns the original order', async () => {
    let active = 0;
    let peak = 0;
    let release!: () => void;
    const first = new Promise<void>(resolve => { release = resolve; });
    const finished: number[] = [];
    const result = await uploadBatch([1, 2, 3, 4], async id => {
      peak = Math.max(peak, ++active);
      if (id === 1) await first;
      if (id === 4) release();
      active--;
      finished.push(id);
      return id;
    });
    expect(peak).toBe(2);
    expect(finished).toEqual([2, 3, 4, 1]);
    expect(result).toEqual([1, 2, 3, 4]);
  });

  it('stops scheduling after failure and waits for outstanding files before cleanup', async () => {
    const history: string[] = [];
    const batch = uploadBatch(['slow', 'bad', 'unsent'], async id => {
      history.push(id);
      if (id === 'bad') throw new Error('upload failed');
      await new Promise(resolve => setTimeout(resolve, 5));
      history.push('stored');
    });
    await expect(batch).rejects.toThrow('upload failed');
    expect(history).toEqual(['slow', 'bad', 'stored']);
  });
});
