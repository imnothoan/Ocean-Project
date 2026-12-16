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

export type NoticeKind = NonNullable<OceanNotification['kind']>;

// The volunteer trigger inserts without kind/priority, so its rows get the DB
// defaults ('report', 'normal'); the title keeps them volunteer.
export function noticeKind(n: OceanNotification): NoticeKind {
  if (n.title === 'Volunteer application') return 'volunteer';
  if (n.kind) return n.kind;
  return n.report_id ? 'report' : 'system';
}

// Fixed English bodies stored in the DB. Only these are translated for display;
// all logic keeps comparing against the original n.title / n.body.
const fixedBodies = new Set<string>([
  'Please review the latest safety guidelines',
  'Join our journey to protect the ocean and make a difference.',
  "Every small action counts. We're glad to have you",
  'Your profile has been approved.',
]);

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
  return fixedBodies.has(body) ? tr(body) : body;
}
