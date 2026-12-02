import { submitReportWithEvidence } from '../../lib/supabase';
import type { Photo } from './media';
import { localDateKey, localTime } from './eventDates';
import { observationInstant } from './observationDate';
import { parseReportCoordinates } from './reportLocation';
import { action, required, result, type Controller } from './workflow';

const severityRows = [
  ['Low', '242:4800', '242:4805', '242:4807'],
  ['Moderate', '242:4818', '242:4823', '242:4825'],
  ['High', '242:4827', '242:4833', '242:4835'],
  ['Critical', '242:4838', '242:4843', '242:4845'],
];
const speciesRows = [
  ['Green sea turtle', '255:720', '255:742', '255:744'],
  ['Hawksbill sea turtle', '255:746', '255:768', '255:770'],
  ['Dugong', '255:771', '255:772', '255:774'],
  ['Not sure', '255:785', '255:789', '255:791'],
];
export function startFieldReport(c: Controller, kind: 'pollution' | 'animal', species = '') {
  for (const key of [
    'reportPhotos',
    'previewPhoto',
    'reportLocation',
    'shareMapPin',
    'observation',
    'reportAmount',
    'severity',
    'waste',
    'reportId',
    'submittedReport',
  ])
    c.setValue(key, '');
  c.setValue('species', species);
  const now = new Date();
  c.setValue('observedAt', '');
  c.setValue('observedOn', localDateKey(now));
  c.setValue('observedTime', localTime(now));
  c.go(kind === 'animal' ? '230:1356' : '230:1213');
}

export function reportDraft(c: Controller) {
  const { id, values: v, binding: b } = c;
  const photos: Photo[] = v.reportPhotos ? JSON.parse(v.reportPhotos) : [];
  const location = v.reportLocation || '';
  const observation = v.observation?.trim() || '';
  if (id === '230:1093') {
    action(c, ['230:2205'], () => startFieldReport(c, 'animal'));
    action(c, ['230:2160'], () => startFieldReport(c, 'pollution'));
  }
  if (id === '230:1237' || id === '230:2121') {
    const animal = id === '230:2121';
    action(c, [animal ? '255:871' : '242:4769'], () =>
      c.run(async () => {
        if (required(location, 'Nhập địa điểm hoặc dùng định vị.').length < 2)
          throw new Error('Vị trí cần ít nhất 2 ký tự.');
        if (animal) observationInstant(v.observedOn,v.observedTime);
        c.go(animal ? '230:2098' : '230:1261');
      }),
    );
  }
  if (id === '230:1261' || id === '230:2029') {
    const animal = id === '230:2029';
    const key = animal ? 'species' : 'severity';
    for (const [name, card, label, radio] of animal ? speciesRows : severityRows) {
      const selected = v[key] === name;
      action(c, [card, label], () => c.setValue(key, name));
      b.tint[card] = selected ? '#eaf8fb' : '#ffffff';
      b.tint[radio] = selected ? '#0186a8' : '#e6f3f8';
    }
    b.hidden.add(animal ? '255:745' : '242:4836');
    if (animal) b.labels['255:718'] = v.species || 'Select a species';
    action(c, [animal ? '255:799' : '242:4855'], () =>
      c.run(async () => {
        required(v[key], animal ? 'Chọn một loài hoặc Not sure.' : 'Chọn mức độ ô nhiễm.');
        c.go(animal ? '230:2121' : '230:1285');
      }),
    );
  }
  if (id === '230:1285') {
    action(c, ['242:4909', '242:4927'], () =>
      c.run(async () => {
        required(v.waste, 'Chọn ít nhất một loại rác.');
        c.go('230:1333');
      }),
    );
  }
  if (id === '230:1333') {
    action(c, ['242:4988'], () =>
      c.run(async () => {
        if (observation.length < 3 || observation.length > 300)
          throw new Error('Nhập mô tả từ 3 đến 300 ký tự.');
        observationInstant(v.observedOn,v.observedTime);
        c.go('230:1425');
      }),
    );
  }
  if (id === '230:1425' || id === '230:2098') {
    const animal = id === '230:2098';
    action(c, [animal ? '255:944' : '1253:3038'], () =>
      c.run(async () => {
        if (v.submittedReport) {
          c.setValue('reportId', v.submittedReport);
          c.go('230:1402');
          return;
        }
        const title = animal ? required(v.species, 'Chọn loài vừa quan sát.') : observation;
        const details = {
          observation,
          severity: v.severity || '',
          waste: v.waste || '',
          amount: v.reportAmount || '',
          observedAt: observationInstant(v.observedOn,v.observedTime) || v.observedAt || '',
          observedOn: v.observedOn || '',
          species: v.species || '',
        };
        const saved = result(
          await submitReportWithEvidence({
            title,
            location,
            category: animal ? 'animal' : 'pollution',
            photos,
            shareMapPin: v.shareMapPin === 'yes' && !!parseReportCoordinates(location),
            details,
          }),
        );
        if (!saved) throw new Error('Chưa nhận được mã báo cáo từ máy chủ.');
        c.setValue('submittedReport', saved.id);
        c.setValue('reportId', saved.id);
        c.refresh();
        c.go('230:1402');
      }, true),
    );
  }
}
