import { HttpError } from '../../middleware/errors.js';

const localService = 'http://127.0.0.1:8001';
let warned = false;

// The phone launcher starts Express and Expo. PhoBERT is optional on the laptop.
// Match whole phrases only, so ordinary words containing a match stay valid.
function localCheck(text: string) {
  const normalized = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  return !/\b(?:dit me|du ma may|do ngu|thang ngu|con cho chet|cut me|vai lon|fuck you|kill yourself|go die|you idiot)\b/.test(normalized);
}

function unavailable() {
  return new HttpError(503, 'Hệ thống kiểm duyệt đang tạm thời gián đoạn. Vui lòng thử lại.', 'moderation_unavailable');
}

export async function moderateComment(text: string): Promise<void> {
  const baseUrl = (process.env.AI_SERVICE_URL || localService).replace(/\/+$/, '');
  const local = ['development', 'test'].includes(process.env.NODE_ENV || 'development')
    && [localService, 'http://localhost:8001'].includes(baseUrl);
  let allowed: boolean;

  try {
    const response = await fetch(`${baseUrl}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(local ? 2500 : 10000),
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
  } catch (error) {
    if (!local || error instanceof HttpError || error instanceof SyntaxError) {
      throw unavailable();
    }
    if (!warned) {
      console.warn('Local PhoBERT unavailable. Using basic comment filtering until it responds.');
      warned = true;
    }
    allowed = localCheck(text);
  }

  if (!allowed) {
    throw new HttpError(
      422,
      'Bình luận có thể chứa ngôn từ không phù hợp. Vui lòng chỉnh sửa và gửi lại.',
      'toxic_comment',
    );
  }
}
