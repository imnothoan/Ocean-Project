import { expect, it } from 'vitest';
import { avatarPreview, privateAvatar } from '../src/modules/storage/avatar.js';
import { png } from './helpers.js';

it('always rechecks the private object before reusing a preview, including revoked access', async () => {
  const first = await privateAvatar('viewer', 'owner', async (etag) => {
    expect(etag).toBeUndefined();
    return new Response(new Uint8Array(png), { headers: { etag: '"version1"' } });
  });
  expect(first.uri).toMatch(/^data:image\/webp;base64,/);
  const same = await privateAvatar('viewer', 'owner', async (etag) => {
    expect(etag).toBe('"version1"');
    return new Response(null, { status: 304 });
  });
  expect(same.uri).toBe(first.uri);
  for (const viewer of ['stranger', 'viewer', 'viewer']) {
    const denied = await privateAvatar(viewer, 'owner', async () => new Response(null, { status: 404 }));
    expect(denied.uri).toBe('');
  }
  await privateAvatar('viewer', 'owner', async (etag) => {
    expect(etag).toBeUndefined();
    return new Response(null, { status: 400 });
  });
});

it('rejects a non-image and distinguishes a network failure from an absent avatar', async () => {
  expect(await avatarPreview(Buffer.from('not a photo'))).toBe('');
  await expect(privateAvatar('member', 'member', async () => new Response(null, { status: 502 })))
    .rejects.toMatchObject({ status: 502 });
});
