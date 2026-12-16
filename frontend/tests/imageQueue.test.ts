import { expect, it } from 'vitest';
import { ImageQueue } from '../src/lib/imageQueue';

it('shares a report transfer until the last visible row leaves and rechecks on a later visit', async () => {
  const queue = new ImageQueue(2);
  const a = new AbortController(), b = new AbortController();
  const started: AbortSignal[] = [];
  const read = async (signal: AbortSignal) => { started.push(signal); return 'preview'; };
  const first = queue.thumbnail('evidence', a.signal, read);
  const second = queue.thumbnail('evidence', b.signal, read);
  a.abort();
  expect(started).toHaveLength(1);
  expect(started[0].aborted).toBe(false);
  expect(await Promise.all([first, second])).toEqual([undefined, 'preview']);
  await queue.thumbnail('evidence', b.signal, read);
  expect(started).toHaveLength(2);
  const old = queue.thumbnail('evidence', b.signal, read);
  b.abort();
  expect(started[2].aborted).toBe(true);
  expect(await old).toBeUndefined();
});

it('separates viewers, paths and failed thumbnail attempts', async () => {
  const queue = new ImageQueue(3), other = new ImageQueue(3);
  const { signal } = new AbortController();
  let count = 0;
  const read = async () => String(++count);
  expect(await Promise.all([queue.thumbnail('report', signal, read), other.thumbnail('report', signal, read),
    queue.thumbnail('avatar', signal, read)])).toEqual(['1', '2', '3']);
  await expect(queue.thumbnail('report', signal, async () => { throw Error('offline'); })).rejects.toThrow('offline');
  expect(await queue.thumbnail('report', signal, read)).toBe('4');
});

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
