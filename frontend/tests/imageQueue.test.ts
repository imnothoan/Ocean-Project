import { expect, it } from 'vitest';
import { ImageQueue } from '../src/lib/imageQueue';

it('reserves capacity for navigation and skips rows unmounted while waiting', async () => {
  const queue = new ImageQueue(2);
  const active = new AbortController();
  const oldScreen = new AbortController();
  let started = 0;
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const read = async () => { started++; await blocked; return 'uri'; };
  const reads = [
    queue.run(active.signal, read),
    queue.run(active.signal, read),
    queue.run(oldScreen.signal, read),
    queue.run(active.signal, read),
  ];
  oldScreen.abort();
  expect(started).toBe(2);
  release();
  expect(await Promise.all(reads)).toEqual(['uri', 'uri', undefined, 'uri']);
  expect(started).toBe(3);
});

it('releases a slot on failure so the next image can load', async () => {
  const queue = new ImageQueue(1);
  const { signal } = new AbortController();
  const failure = queue.run(signal, async () => { throw Error('offline'); });
  const next = queue.run(signal, async () => 'next image');
  await expect(failure).rejects.toThrow('offline');
  expect(await next).toBe('next image');
});
