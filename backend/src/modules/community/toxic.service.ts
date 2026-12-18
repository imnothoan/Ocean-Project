import { HttpError } from '../../middleware/errors.js';

const localService = 'http://127.0.0.1:8001';
let warned = false;

function unavailable() {
  return new HttpError(503, 'Hệ thống kiểm duyệt đang tạm thời gián đoạn. Vui lòng thử lại.', 'moderation_unavailable');
}

export async function moderateComment(text: string): Promise<void> {
  const baseUrl = (process.env.AI_SERVICE_URL || localService).replace(/\/+$/, '');
  const local = ['development', 'test'].includes(process.env.NODE_ENV || 'development')
    && /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(baseUrl);
  let allowed: boolean;

  try {
    const signal = AbortSignal.timeout(local ? 2500 : 10000);
    if (local) {
      // Another laptop service can own the configured port. Check before sending it any user text.
      const health = await fetch(`${baseUrl}/health/toxic`, { signal, redirect: 'error' });
      const info = health.ok ? await health.json().catch(() => null) : null;
      if (info?.status !== 'ok' || info.model !== 'PhoBERT') throw new Error('Local PhoBERT unavailable');
    }
    const response = await fetch(`${baseUrl}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal,
      redirect: 'error',
    });
    if (response.status >= 500) throw new Error('Moderation service unavailable');
    if (!response.ok) throw unavailable();
    const result = await response.json();
    if (
      !result ||
      typeof result.allowed !== 'boolean' ||
      !['CLEAN', 'OFFENSIVE', 'HATE'].includes(result.label) ||
      result.allowed !== (result.label === 'CLEAN')
    ) {
      throw unavailable();
    }
    allowed = result.allowed;
    warned = false;
  } catch (error) {
    if (!local || error instanceof HttpError || error instanceof SyntaxError) {
      throw unavailable();
    }
    if (!warned) {
      console.warn('Local PhoBERT is offline. Comments will be unmoderated until it responds.');
      warned = true;
    }
    return;
  }

  if (!allowed) {
    throw new HttpError(
      422,
      'Bình luận có thể chứa ngôn từ không phù hợp. Vui lòng chỉnh sửa và gửi lại.',
      'toxic_comment',
    );
  }
}
