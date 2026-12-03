import { tr } from '../../i18n/messages';
import type { OceanNotification } from '../../lib/supabase';

// The database stores these system messages in English. A reviewer's reason is free text.
export function notificationBody({ title, body }: Pick<OceanNotification, 'title' | 'body'>) {
  if (title === 'Report update') {
    const status = /^Status: (submitted|reviewing|resolved|rejected)$/.exec(body);
    if (status) return tr('Status: {status}', { status: tr(status[1]) });
    if (body.startsWith('Rejected · ')) return tr('Rejected · {reason}', { reason: body.slice('Rejected · '.length) });
  }
  if (title === 'Volunteer application') {
    const status = /^Application (pending|approved|rejected)$/.exec(body);
    if (status) return tr('Application {status}', { status: tr(status[1]) });
  }
  return body;
}
