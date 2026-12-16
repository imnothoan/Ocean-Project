import { expect, it, vi } from 'vitest';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { publicCard, forgetAvatar, forgetCard, privateImage, privatePreview } from '../src/modules/storage/previews.js';
import { avatarCache } from '../src/modules/storage/avatarCache.js';
import { png } from './helpers.js';

it('revalidates a protected laptop thumbnail after restart and drops it on removal or replacement', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'avatar-test-'));
  const secret = randomBytes(48).toString('hex');
  const cache = avatarCache(dir, secret, 'project', 'me')!;
  const read = (load: (etag?: string) => Promise<Response>) =>
    privatePreview('me', 'avatar', 'me/avatar', load, cache);
  try {
    expect(avatarCache(dir, 'default', 'project', 'me')).toBeUndefined();
    const first = await read(async () => new Response(new Uint8Array(png), { headers: { etag: '"one"' } }));
    const [name] = await readdir(dir);
    const contents = await readFile(join(dir, name));
    expect(contents.includes(first.uri)).toBe(false);
    expect(contents.includes('"one"')).toBe(false);
    expect(await avatarCache(dir, secret, 'project', 'other')!.read()).toBeUndefined();
    expect(await avatarCache(dir, secret, 'other-project', 'me')!.read()).toBeUndefined();
    forgetAvatar('me');
    const same = await read(async tag => {
      expect(tag).toBe('"one"');
      return new Response(null, { status: 304 });
    });
    expect(same).toEqual(first);
    await read(async () => new Response(new Uint8Array(png), { headers: { etag: '"two"' } }));
    expect((await cache.read())?.etag).toBe('"two"');
    forgetAvatar('me');
    expect(await read(async () => new Response(null, { status: 403 }))).toEqual({ uri: '' });
    expect(await cache.read()).toBeUndefined();
    await writeFile(join(dir, name), contents.subarray(0, contents.length - 1));
    expect(await cache.read()).toBeUndefined();
    await read(async tag => {
      expect(tag).toBeUndefined();
      return new Response(new Uint8Array(png), { headers: { etag: '"new"' } });
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 86400001);
    expect(await cache.read()).toBeUndefined();
  } finally {
    vi.useRealTimers();
    forgetAvatar('me');
    await rm(dir, { recursive: true, force: true });
  }
});

it('never persists teammates or evidence even when a laptop cache is provided', async () => {
  const cache = { read: vi.fn(), write: vi.fn(), clear: vi.fn() };
  const load = async () => new Response(new Uint8Array(png), { headers: { etag: '"private"' } });
  await privatePreview('owner', 'evidence', 'owner/avatar', load, cache);
  await privatePreview('owner', 'avatar', 'peer/avatar', load, cache);
  expect(cache.read).not.toHaveBeenCalled();
  expect(cache.write).not.toHaveBeenCalled();
});

it('always rechecks the private object before reusing a preview, including revoked access', async () => {
  const first = await privatePreview('viewer', 'avatar', 'owner', async (etag) => {
    expect(etag).toBeUndefined();
    return new Response(new Uint8Array(png), { headers: { etag: '"version1"' } });
  });
  expect(first.uri).toMatch(/^data:image\/webp;base64,/);
  const same = await privatePreview('viewer', 'avatar', 'owner', async (etag) => {
    expect(etag).toBe('"version1"');
    return new Response(null, { status: 304 });
  });
  expect(same.uri).toBe(first.uri);
  for (const viewer of ['stranger', 'viewer', 'viewer']) {
    const denied = await privatePreview(viewer, 'avatar', 'owner', async () => new Response(null, { status: 404 }));
    expect(denied.uri).toBe('');
  }
  await privatePreview('viewer', 'avatar', 'owner', async (etag) => {
    expect(etag).toBeUndefined();
    return new Response(null, { status: 400 });
  });
});

it('rejects a non-image and distinguishes a network failure from an absent avatar', async () => {
  expect(await privateImage(Buffer.from('not a photo'), 'avatar')).toBe('');
  await expect(privatePreview('member', 'avatar', 'member', async () => new Response(null, { status: 502 })))
    .rejects.toMatchObject({ status: 502 });
});

it('shares public reads by album only, clears on delete and retries failures', async () => {
  let calls = 0;
  const read = async () => { calls++; return png; };
  const post = () => publicCard('community-photos', 'test.png', read);
  await Promise.all([post(), post()]);
  expect(calls).toBe(1);
  await publicCard('event-photos', 'test.png', read);
  expect(calls).toBe(2);
  expect(() => publicCard('report-evidence', 'test.png', read)).toThrow();
  expect(() => publicCard('profile-photos', 'test.png', read)).toThrow();
  forgetCard('community-photos', 'test.png');
  await expect(publicCard('community-photos', 'test.png', async () => { throw Error('offline'); }))
    .rejects.toThrow('offline');
  await post();
  expect(calls).toBe(3);
});

it('never returns an avatar as evidence or another viewer’s preview when the path matches', async () => {
  await privatePreview('account', 'avatar', 'same', async () =>
    new Response(new Uint8Array(png), { headers: { etag: '"private"' } }));
  const deny = async (etag?: string) => {
    expect(etag).toBeUndefined();
    return new Response(null, { status: 403 });
  };
  expect(await privatePreview('account', 'evidence', 'same', deny)).toEqual({ uri: '' });
  expect(await privatePreview('another', 'avatar', 'same', deny)).toEqual({ uri: '' });
});
