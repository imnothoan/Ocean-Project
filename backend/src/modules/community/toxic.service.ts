import { HttpError } from '../../middleware/errors.js';

export async function moderateComment(text: string): Promise<void> {
  const baseUrl = (
    process.env.AI_SERVICE_URL ||
    'http://127.0.0.1:8001'
  ).replace(/\/+$/, '');

  let result;

  try {
    const response = await fetch(`${baseUrl}/moderate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error('AI response failed');
    }

    result = await response.json();

    if (
      !result ||
      typeof result.allowed !== 'boolean' ||
      !['CLEAN', 'OFFENSIVE', 'HATE'].includes(result.label) ||
      result.allowed !== (result.label === 'CLEAN')
    ) {
      throw new Error('Invalid AI response');
    }
  } catch {
    throw new HttpError(
      503,
      'Hệ thống kiểm duyệt đang tạm thời gián đoạn. Vui lòng thử lại.',
      'moderation_unavailable',
    );
  }

  if (!result.allowed) {
    throw new HttpError(
      422,
      'Bình luận có thể chứa ngôn từ không phù hợp. Vui lòng chỉnh sửa và gửi lại.',
      'toxic_comment',
    );
  }
}
