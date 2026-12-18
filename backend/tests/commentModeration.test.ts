import { afterEach, expect, it, vi } from 'vitest';
import { moderateComment } from '../src/modules/community/toxic.service.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('keeps laptop comments available during an outage and honors the next model decision', async () => {
  vi.stubEnv('AI_SERVICE_URL', undefined);
  const service = vi.fn()
    .mockRejectedValueOnce(new TypeError('fetch failed'))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ allowed: false, label: 'OFFENSIVE' }))
    .mockResolvedValueOnce(Response.json({ allowed: true, label: 'CLEAN' }));
  vi.stubGlobal('fetch', service);
  const message = 'Mình đăng ký dọn biển ở Mỹ Khê nhé!';
  await expect(moderateComment(message)).resolves.toBeUndefined();
  await expect(moderateComment('Đồ ngu!')).rejects.toMatchObject({ status: 422 });
  await expect(moderateComment(message)).rejects.toMatchObject({ status: 422 });
  await expect(moderateComment(message)).resolves.toBeUndefined();
});

it('never substitutes the laptop filter for production, remote moderation or an invalid decision', async () => {
  vi.stubEnv('AI_SERVICE_URL', undefined);
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ allowed: true, label: 'HATE' }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockRejectedValue(new TypeError('fetch failed')));
  const blocked = () => expect(moderateComment('Hello')).rejects.toMatchObject({ status: 503 });
  await blocked();
  await blocked();
  vi.stubEnv('NODE_ENV', 'production');
  await blocked();
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('AI_SERVICE_URL', 'https://example.invalid');
  await blocked();
});
