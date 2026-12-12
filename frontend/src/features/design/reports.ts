import { type OceanReport } from '../../lib/services';
import { recordReference } from './share';
import { reportDraft } from './reportDraft';
import { choices, type Controller } from './workflow';

export function reports(c: Controller, rows: OceanReport[]) {
  const { id, values: v } = c;
  const report = rows.find((r) => r.id === v.reportId);
  reportDraft(c);
  if (id === '1249:216') {
    recordReference(c, '1249:233', report?.id || v.reportId);
  }
  if (id === '230:2075') {
    choices(c, 'inboxFilter', { '255:964': 'All', '255:966': 'Unread', '255:968': 'Alerts' });
  }
}
