import { tr } from '../../i18n/messages';
import type { OceanReport } from '../../lib/services';
import { ReportEvidence } from './ReportEvidence';
import { action, type Controller } from './workflow';

export function review(c: Controller, rows: OceanReport[]) {
  const { id, values: v, binding: b } = c;
  const report = rows.find((r) => r.id === v.reportId);
  function photo(node: string, path?: string) {
    if (path) b.replacements[node] = <ReportEvidence path={path} />;
    else b.hidden.add(node);
  }
  if (id === '1253:343') {
    ['1253:422', '1253:423', '1253:425'].forEach((n, i) =>
      photo(n, report?.report_evidence?.[i]?.storage_path),
    );
    b.labels['1253:375'] = tr('ATTACHED PHOTOS ({value})', {
      value: report?.report_evidence?.length || 0,
    });
    action(c, ['1253:383'], () => c.go('1253:427'));
  }
  if (id === '1253:427') {
    if (report?.report_evidence?.length) {
      b.hidden.delete('1253:498');
      photo('1253:498', report.report_evidence[0].storage_path);
    }
  }
}
