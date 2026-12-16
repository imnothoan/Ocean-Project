import { expect, it } from 'vitest';
import { publicCard, forgetCard, privateImage, privatePreview } from '../src/modules/storage/previews.js';
import { png } from './helpers.js';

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
