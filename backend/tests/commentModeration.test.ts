import { afterEach, expect, it, vi } from 'vitest';
import { moderateComment } from '../src/modules/community/toxic.service.js';

const ready = () => Response.json({ status: 'ok', model: 'PhoBERT' });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('keeps laptop comments available during an outage and honors the next model decision', async () => {
  vi.stubEnv('AI_SERVICE_URL', undefined);
  const service = vi.fn()
    .mockRejectedValueOnce(new TypeError('fetch failed'))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(ready())
    .mockResolvedValueOnce(Response.json({ allowed: false, label: 'OFFENSIVE' }))
    .mockResolvedValueOnce(ready())
    .mockResolvedValueOnce(Response.json({ allowed: true, label: 'CLEAN' }));
  vi.stubGlobal('fetch', service);
  const message = 'Mình đăng ký dọn biển ở Mỹ Khê nhé!';
  await expect(moderateComment(message)).resolves.toBeUndefined();
  await expect(moderateComment('Đồ ngu!')).resolves.toBeUndefined();
  await expect(moderateComment(message)).rejects.toMatchObject({ status: 422 });
  await expect(moderateComment(message)).resolves.toBeUndefined();
});

it('keeps production, remote services and invalid model decisions strict', async () => {
  vi.stubEnv('AI_SERVICE_URL', undefined);
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(ready())
    .mockResolvedValueOnce(Response.json({ allowed: true, label: 'HATE' }))
    .mockResolvedValueOnce(ready())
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

it('does not post comment text to an unrelated service on the default port', async () => {
  vi.stubEnv('AI_SERVICE_URL', undefined);
  const service = vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }));
  vi.stubGlobal('fetch', service);
  await expect(moderateComment('Cảm ơn bạn!')).resolves.toBeUndefined();
  expect(service).toHaveBeenCalledTimes(1);
  expect(service).toHaveBeenCalledWith('http://127.0.0.1:8001/health/toxic', expect.not.objectContaining({ body: expect.anything() }));
});
