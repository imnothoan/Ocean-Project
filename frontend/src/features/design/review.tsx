import { tr, uiLocale } from '../../i18n/messages';
import * as Clipboard from 'expo-clipboard';
import { formatCoordinates, parseReportCoordinates } from './reportLocation';
import { observationLabel } from './observationDate';
import { Text } from 'react-native';
import type { OceanReport } from '../../lib/supabase';
import { ReportEvidence } from './ReportEvidence';
import ReportLocationMap from './ReportLocationMap';
import { action, choices, field, type Controller } from './workflow';

const categoryLabels = { pollution: 'Pollution', animal: 'Wildlife', recycle: 'Recycling' } as const;

export function review(c: Controller, rows: OceanReport[]) {
  const { id, values: v, binding: b } = c;
  const report = rows.find((r) => r.id === v.reportId);
  function photo(node: string, path?: string) {
    if (path) b.replacements[node] = <ReportEvidence path={path} />;
    else b.hidden.add(node);
  }
  if (id === '292:4022') {
    field(c, '292:4025', 'modSearch', tr('Search title, ID, or area'));
    choices(c, 'modSeverity', { '292:4029': 'All', '292:4030': 'Urgent', '292:4031': 'Moderate' });
  }
  if (id === '562:828' || id === '692:816') {
    const admin = id === '692:816';
    const thumbs = admin
      ? ['692:901', '692:900', '692:899']
      : ['562:859', '562:860', '562:861', '562:862'];
    const evidence = [
      ...(report?.report_evidence || []).map((e) => e.storage_path),
      ...(report?.report_followups || []).flatMap((f) => (f.evidence_path ? [f.evidence_path] : [])),
    ];
    const index = Math.min(Math.max(0, Number(v.evidenceIndex) || 0), Math.max(evidence.length - 1, 0));
    const hero = admin ? '692:895' : '562:863';
    if (!evidence.length)
      b.replacements[hero] = (
        <Text style={{ color: '#3f596b', alignSelf: 'center', marginTop: 24 }}>
          {tr('No photo evidence')}
        </Text>
      );
    else photo(hero, evidence[index]);
    thumbs.forEach((n, i) => {
      photo(n, evidence[i]);
      action(c, [n], () => c.setValue('evidenceIndex', String(i)));
    });
    action(c, ['562:852'], () => c.setValue('evidenceIndex', String(Math.max(0, index - 1))));
    action(c, ['562:855'], () =>
      c.setValue('evidenceIndex', String(Math.min(evidence.length - 1, index + 1))),
    );
    if (admin) {
      const point = parseReportCoordinates(report?.location || '');
      const coordinates = point ? formatCoordinates(point) : '';
      Object.assign(b.labels, {
        '692:839': report?.title || tr('Select a report'),
        '692:837': '',
        '692:840': report?.location || '',
        '692:846': report?.title || '',
        '692:851': report ? tr(categoryLabels[report.category]) : '',
        '692:852': report ? tr(report.status) : '',
        '692:855': report?.id || '',
        '692:860': coordinates || tr('No coordinates recorded'),
        '692:861': '',
        '692:867': v.copiedLocation === coordinates && coordinates ? tr('Copied') : tr('Copy'),
        '692:871': tr('Field note'),
        '692:872': tr(report?.details?.severity || ''),
        '692:873': report?.details?.observation || report?.title || '',
        '692:878': tr('{length} photos', { length: evidence.length }),
        '692:881': tr('Submission details'),
        '692:883': tr('Observed at'),
        '692:884': observationLabel(report?.details?.observedAt) || '—',
        '692:886': '—',
        '692:889': '—',
        '692:898': report ? new Date(report.created_at).toLocaleString(uiLocale()) : '',
        '692:821': tr('Reporter updates'),
        '692:822': tr('Latest follow-up'),
        '692:825': tr('Visible to reporter and reviewers'),
        '692:829': report?.report_followups?.[0]?.note || tr('No follow-up yet.'),
      });
      b.replacements['692:833'] = <ReportLocationMap location={report?.location || ''} />;
      for (const n of ['692:835', '692:836', '692:862']) b.hidden.add(n);
      if (coordinates) {
        action(c, ['692:866', '692:867'], () => c.run(async () => {
          if (!(await Clipboard.setStringAsync(coordinates))) throw new Error('Could not copy the coordinates.');
          c.setValue('copiedLocation', coordinates);
        }));
      } else {
        b.hidden.add('692:866');
        b.hidden.add('692:867');
      }
      action(c, ['692:841'], () => { c.setValue('mapKind', 'report'); c.go('403:3026'); });
    } else {
      Object.assign(b.labels, {
        '562:839':
          report?.details?.observation ||
          report?.title ||
          tr('Select a report from the map or report history.'),
        '562:842': report?.title || tr('Report details'),
        '562:845': tr(report?.details?.severity || '—'),
        '562:848': report ? tr(report.status) : '',
        '562:849': report ? new Date(report.created_at).toLocaleDateString(uiLocale()) : '',
      });
      action(c, ['562:831', '562:832'], () => {
        c.setValue('eventPlace', report?.location || '');
        c.go('258:1226');
      });
    }
  }
  if (id === '1249:216') {
    photo('1249:335', report?.report_evidence?.[0]?.storage_path);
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
