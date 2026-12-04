import { tr } from '../../i18n/messages';
import type { OceanNotification } from '../../lib/services';

export const reviewReasons = [
  'Incorrect location',
  'Already cleaned',
  'Spam or incorrect report',
  'Unclear photo',
] as const;
const systemNotes = new Set<string>([
  ...reviewReasons,
  'Báo cáo đã được tiếp nhận.',
  'Trạng thái báo cáo đã được cập nhật.',
]);

export function reviewNote(note: string) {
  return systemNotes.has(note) ? tr(note) : note;
}

// Translate system decisions. A note written by a reviewer keeps its original wording.
export function notificationBody({ title, body }: Pick<OceanNotification, 'title' | 'body'>) {
  if (title === 'Report update') {
    const status = /^Status: (submitted|reviewing|resolved|rejected)$/.exec(body);
    if (status) return tr('Status: {status}', { status: tr(status[1]) });
    if (body.startsWith('Rejected · '))
      return tr('Rejected · {reason}', { reason: reviewNote(body.slice('Rejected · '.length)) });
  }
  if (title === 'Volunteer application') {
    const status = /^Application (pending|approved|rejected)$/.exec(body);
    if (status) return tr('Application {status}', { status: tr(status[1]) });
  }
  return body;
}
