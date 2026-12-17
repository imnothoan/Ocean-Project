import { Alert, Platform } from 'react-native';
import { eventPhase } from './eventPhase';
import { weightText } from './impactMeasurements';
import { alertStep, showAlert } from './eventSteps';
import { draftItems, preparation } from './preparation';
import { tr, uiLocale } from '../../i18n/messages';
import { recordReference, shareText } from './share';
import {
  createEvent,
  updateEvent,
  recordEventCheckIn,
  submitEventFeedback,
  createEventRecap,
  deleteEvent,
  type OceanEvent,
} from '../../lib/services';
import { action, choices, field, required, result, type Controller } from './workflow';
import { api } from '../../lib/api';
import { eventCoordinates, formatCoordinates, parseReportCoordinates } from './reportLocation';
import { eventStart, localDateKey, localTime } from './eventDates';
import { pickPhoto, pickPhotos, type Photo } from './media';
import { withEventPhoto, withEventPhotos } from './eventPhotos';
import { editFundKeys, fundraiserDraft } from './vietqr';
import { removeFundraiser, saveFundraiser } from './fundraiserApi';
import type { Attendance } from './useProjectData';

export type Registration = {
  id: string;
  event_id: string;
  owner_id: string;
  status: string;
  participant_name: string;
  volunteer_role: string;
};
const eventDate = (e?: OceanEvent) => (e ? new Date(e.event_date).toLocaleString(uiLocale()) : '');
const draftKeys = [
  'eventName',
  'eventDescription',
  'eventPlace',
  'eventPoint',
  'eventDifficultyDraft',
  'eventDate',
  'eventTime',
  'activityType',
  'duration',
  'capacity',
  'safety',
  'eventPhoto',
  'fundBank',
  'fundAccount',
  'fundName',
  'fundGoal',
  'createPreparation',
];

function recapNumber(value: string | undefined, label: string, integer = false) {
  const input = value?.trim().replace(',', '.');
  if (!input) return null;
  const number = Number(input);
  if (!/^\d+(?:\.\d+)?$/.test(input) || !Number.isFinite(number) ||
    (integer && (!Number.isInteger(number) || number > 2147483647))) {
    throw new Error(integer ? 'Nhập số người tham gia bằng số nguyên không âm.' : 'Kiểm tra số đo ' + label + '.');
  }
  return number;
}

export function events(
  c: Controller,
  events: OceanEvent[],
  registrations: Registration[],
  checkins: Attendance[] = [],
  recaps: Array<{ event_id: string }> = [],
) {
  const { id, values: v, binding: b } = c;
  const selected = events.find((e) => e.id === v.eventId);
  const eid = () => required(selected?.id, 'Chọn một sự kiện từ danh sách.');
  const attendees = registrations.filter((r) => r.event_id === selected?.id);
  const mine = attendees.find((r) => r.owner_id === c.user?.id);
  const checked = checkins.find((r) => r.event_id === selected?.id);
  const owner = !!selected && !!c.user && selected.owner_id === c.user.id;
  const open = (e: OceanEvent | undefined, to: string) =>
    c.run(async () => {
      if (!e) throw new Error('Chưa có sự kiện ở mục này.');
      c.setValue('eventId', e.id);
      c.go(to);
    });
  const pick = (key: string) =>
    c.run(async () => {
      const p = await pickPhoto(false);
      if (p) c.setValue(key, JSON.stringify(p));
    }, true);
  const getPhoto = (key: string): Photo | undefined => (v[key] ? JSON.parse(v[key]) : undefined);
  if (id === '258:735') {
    const closed = !!selected && (!!selected.ended_at || Date.parse(selected.event_date) <= Date.now());
    // An organizer's finished event goes straight to its recap.
    const finished = owner && !!selected && eventPhase(selected) === 'ended';
    const recapped = recaps.some((r) => r.event_id === selected?.id);
    b.labels['258:752'] = finished
      ? recapped
        ? tr('View recap')
        : tr('Post recap')
      : owner
      ? tr('Manage event')
      : checked
        ? tr('View certificate')
        : mine
          ? tr('View participants')
          : closed
            ? tr('View recap')
            : tr('Register for event');
    action(c, ['258:751', '258:752'], () =>
      open(
        selected,
        finished ? (recapped ? '1356:3049' : '1356:310') : owner ? '258:1389' : checked ? '258:1450' : mine ? '258:978' : closed ? '1356:3049' : '258:792',
      ),
    );
  }
  if (id === '258:792') {
    b.labels['258:795'] = selected?.title || tr('Select an event');
    b.labels['258:796'] = eventDate(selected);
    field(c, '258:800', 'participantName', tr('Full name'));
    field(c, '258:803', 'participantEmail', tr('Email address'), {
      value: v.participantEmail ?? c.user?.email ?? '',
      keyboardType: 'email-address',
    });
    field(c, '258:806', 'participantPhone', tr('Phone (optional)'));
    choices(c, 'role', {
      '258:809': 'Collect waste',
      '258:811': 'Sort recyclables',
      '258:813': 'Take photos',
    });
    action(c, ['258:814', '258:815'], () =>
      c.run(async () => {
        const target = eid();
        const name = required(v.participantName, 'Nhập họ tên.');
        const email = required(v.participantEmail ?? c.user?.email, 'Nhập email.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email chưa hợp lệ.');
        if (!mine) {
          const request = await api.post(`/api/events/${target}/registrations`, {
            participant_name: name,
            participant_email: email,
            phone: v.participantPhone || '',
            volunteer_role: v.role || 'Collect waste',
          });
          if (request.error?.code === '23505') throw new Error('Email này đã đăng ký cho sự kiện.');
          result(request);
        }
        c.refresh('roster');
        c.go('258:906');
      }, true),
    );
  }
  if (id === '258:1226') {
    field(c, '258:1235', 'eventName', tr('Event name'));
    field(c, '258:1254', 'eventDescription', tr('Goals and activity details…'), { multiline: true });
    choices(c, 'activityType', {
      '258:1239': 'Cleanup',
      '258:1241': 'Education',
      '258:1243': 'Rescues',
    });
    action(c, ['258:1237', '258:1256'], () => pick('eventPhoto'));
    const photo = getPhoto('eventPhoto');
    if (photo) b.images['258:1256'] = photo.uri;
    action(c, ['258:1245', '258:1246'], () => {
      if (alertStep(1, v)) c.go('258:1279');
    });
  }
  if (id === '258:1279') {
    field(c, '258:1288', 'eventPlace', tr('Location'));
    field(c, '258:1291', 'eventDate', 'YYYY-MM-DD');
    field(c, '258:1294', 'eventTime', 'HH:mm');
    action(c, ['258:1298', '258:1299'], () => {
      if (alertStep(2, v)) c.go('708:684');
    });
  }
  if (id === '700:264') {
    field(c, '700:301', 'safety', tr('Safety notes'), { multiline: true });
    b.labels['700:285'] = tr('Publish event');
    action(c, ['700:284', '700:285'], () => {
      if (!alertStep(1, v) || !alertStep(2, v) || !alertStep(3, v)) return;
      publish();
    });
    const publish = () =>
      c.run(async () => {
        const capacity = Number(v.capacity || 0);
        if (!Number.isSafeInteger(capacity) || capacity < 0)
          throw new Error('Số chỗ cần là số nguyên từ 0 trở lên.');
        const start = eventStart(v.eventDate || '', v.eventTime || '');
        if (start.getTime() <= Date.now()) throw new Error('Chọn thời điểm trong tương lai.');
        const point = parseReportCoordinates(v.eventPoint || v.eventPlace || '');
        const supplies = preparation(draftItems(v.createPreparation));
        const donations = fundraiserDraft(v, 'fund');
        const created = await withEventPhoto(c.user!.id, getPhoto('eventPhoto'), async (path) =>
          result(
            await createEvent({
              title: required(v.eventName, 'Nhập tên sự kiện.'),
              latitude: point?.latitude ?? null, longitude: point?.longitude ?? null, difficulty: v.eventDifficultyDraft || null,
              location: required(v.eventPlace, 'Nhập địa điểm.'),
              description: v.eventDescription || '',
              category: v.activityType || 'Cleanup',
              safety: v.safety || '',
              preparation: supplies,
              cover_path: path,
              event_date: start.toISOString(),
              capacity,
            }),
          ),
        );
        if (!created) throw new Error('Chưa tạo được sự kiện.');
        for (const key of draftKeys) c.setValue(key, '');
        c.setValue('eventId', created.id);
        c.refresh('event');
        c.go('258:1389');
        const saved = donations ? await saveFundraiser(created.id, donations) : undefined;
        if (saved?.error)
          throw new Error(
            'Sự kiện đã được tạo nhưng chưa lưu được tài khoản nhận ủng hộ. Mở Sửa sự kiện để thử lại. (' +
              saved.error.message +
              ')',
          );
      }, true);
  }
  if (id === '258:1389') {
    Object.assign(b.labels, {
      '258:1391': selected?.title || tr('Your event'),
      '258:1392': eventDate(selected),
      '258:1394': String(attendees.length),
      '258:1397': String(attendees.filter((r) => r.status === 'approved').length),
      '258:1400': String(attendees.filter((r) => r.status === 'pending').length),
      '258:1416': tr('Show QR or share code'),
      '258:1418': tr('Delete event'),
    });
    action(c, ['258:1394', '258:1397', '258:1399'], () => c.go('1356:347'));
    action(c, ['258:1415', '258:1416'], () =>
      c.run(async () => {
        const code = result(await api.get<{ code: string }>(`/api/events/${eid()}/checkin-code`))?.code;
        c.setValue('code:' + eid(), String(code));
        c.setValue('codeOpen', 'yes');
      }, true),
    );
    // Deleting removes the event with its registrations, check-ins, feedback and recap, so it asks first.
    const remove = () =>
      c.run(async () => {
        result(await deleteEvent(eid()));
        c.setValue('eventId', '');
        c.refresh('event');
        c.go('564:290');
      }, true);
    action(c, ['258:1418'], () => {
      if (!owner) return;
      const title = tr('Delete this event?');
      const message = tr('“{title}” and its registrations, check-ins, feedback and recap will be permanently deleted. This cannot be undone.', { title: selected!.title });
      if (Platform.OS === 'web') {
        if (globalThis.confirm?.(title + '\n\n' + message)) remove();
        return;
      }
      Alert.alert(title, message, [
        { text: tr('Cancel'), style: 'cancel' },
        { text: tr('Delete event'), style: 'destructive', onPress: remove },
      ]);
    });
    action(c, ['1356:2950'], () => {
      if (!selected) return;
      const date = new Date(selected.event_date);
      for (const [key, value] of Object.entries({
        editName: selected.title,
        editDate: localDateKey(date),
        editTime: localTime(date),
        editPlace: selected.location,
        editPoint: eventCoordinates(selected) ? formatCoordinates(eventCoordinates(selected)!) : '',
        editDifficulty: selected.difficulty || '',
        editFundLoaded: '',
        editCapacity: String(selected.capacity),
        editPreparation: '',
      }))
        c.setValue(key, value);
      c.go('564:441');
    });
  }
  if (id === '564:441' && selected && owner) {
    const date = new Date(selected.event_date);
    const save = () =>
      c.run(async () => {
        const capacity = Number(v.editCapacity ?? selected.capacity);
        if (!Number.isInteger(capacity) || capacity < 0) throw new Error('Số chỗ không hợp lệ.');
        const coordinate = v.editPoint === undefined ? eventCoordinates(selected) : parseReportCoordinates(v.editPoint);
        result(
          await updateEvent(eid(), {
            ...(v.editPreparation ? { preparation: preparation(draftItems(v.editPreparation)) } : {}),
            latitude: coordinate?.latitude ?? null, longitude: coordinate?.longitude ?? null,
            difficulty: (v.editDifficulty ?? selected.difficulty) || null,
            title: required(v.editName ?? selected.title, 'Nhập tên sự kiện.'),
            event_date: eventStart(
              v.editDate ?? localDateKey(date),
              v.editTime ?? localTime(date),
            ).toISOString(),
            location: required(v.editPlace ?? selected.location, 'Nhập địa điểm.'),
            capacity,
          }),
        );
        // Only once the saved account has loaded into the form, so a slow read never erases it.
        if (v.editFundLoaded === selected.id) {
          const donations = fundraiserDraft(v, 'editFund');
          if (donations) result(await saveFundraiser(selected.id, donations));
          else if (v.editFundStored) result(await removeFundraiser(selected.id));
          for (const key of [...editFundKeys, 'editFundStored', 'editFundLoaded']) c.setValue(key, '');
        }
        c.refresh('event');
        c.go('258:1389');
      }, true);
    action(c, ['564:454', '564:456'], () => {
      // Tell the person what is missing before anything is sent.
      try {
        required(v.editName ?? selected.title, 'Nhập tên sự kiện.');
        required(v.editPlace ?? selected.location, 'Nhập địa điểm.');
        eventStart(v.editDate ?? localDateKey(date), v.editTime ?? localTime(date));
        const capacity = Number(v.editCapacity ?? selected.capacity);
        if (!Number.isInteger(capacity) || capacity < 0) throw new Error('Số chỗ không hợp lệ.');
        if (v.editFundLoaded === selected.id) fundraiserDraft(v, 'editFund');
      } catch (e) {
        showAlert(tr('Missing information'), tr(e instanceof Error ? e.message : 'Complete the required fields.'));
        return;
      }
      save();
    });
  }
  if (id === '258:1135') {
    b.labels['258:1137'] = selected?.title || tr('Select an event');
    b.labels['258:1138'] = eventDate(selected);
    field(c, '258:1146', 'checkinCode', tr('Enter the check-in code'));
    action(c, ['258:1139', '258:1140'], () =>
      c.run(async () => {
        const target = eid();
        const attendance = result(
          await recordEventCheckIn(target, required(v.checkinCode, 'Nhập mã do người tổ chức cung cấp.')),
        );
        c.setValue('checkedEvent', target);
        // The hosted API returns the id; the local API wraps it in a row.
        c.setValue(
          'attendanceId',
          String(attendance && typeof attendance === 'object' ? Object.values(attendance)[0] : attendance),
        );
        c.setValue('checkinCode', '');
        c.refresh('attendance');
        c.go('258:1177');
      }, true),
    );
  }
  if (id === '258:1177' || id === '258:1450') {
    const certificate = checked?.id || (v.checkedEvent === v.eventId ? v.attendanceId : '') || '';
    Object.assign(b.labels, {
      '258:1184': selected?.title || '',
      '258:1185': checked
        ? new Date(checked.created_at).toLocaleString(uiLocale())
        : tr('Attendance recorded'),
      '258:1460': mine?.participant_name || tr('Participant'),
      '258:1462': selected?.title || '',
      '258:1463': eventDate(selected),
      '258:1467': tr('Event organizer'),
      '258:1470': tr('View my events'),
    });
    recordReference(c, '258:1188', certificate);
    recordReference(c, '258:1468', certificate, 'Certificate ID: ');
    action(c, ['258:1470'], () => c.go('258:906'));
    action(c, ['258:1472'], () =>
      c.run(async () => {
        await shareText(
          [mine?.participant_name, selected?.title, eventDate(selected), certificate]
            .filter(Boolean)
            .join('\n'),
        );
      }),
    );
  }
  if (id === '258:1500') {
    choices(c, 'enjoyed', { '258:1506': 'Organization', '258:1508': 'Teamwork', '258:1510': 'Impact' });
    choices(c, 'again', { '258:1516': 'Definitely', '258:1518': 'Maybe', '258:1520': 'Next time' });
    field(c, '258:1513', 'feedback', tr('What made this event memorable?'), { multiline: true });
    action(c, ['258:1522'], () =>
      c.run(async () => {
        const rating = Number(v.rating);
        if (!rating) throw new Error('Chọn số sao trước khi gửi.');
        result(await submitEventFeedback(eid(), rating, v.feedback || '', v.enjoyed || '', v.again || ''));
        c.go('1356:3049');
      }, true),
    );
  }
  if (id === '1356:310') {
    const k = 'recap:' + v.eventId + ':';
    field(c, '1356:3014', k + 'body', tr('Write your recap'), { multiline: true });
    field(c, '1356:3038', k + 'kg', tr('Waste collected (kg)'), { keyboardType: 'numeric' });
    // Counted from the people the organizer approved, so it never needs typing.
    b.labels['recap-participants'] = String(attendees.filter((r) => r.status === 'approved').length);
    field(c, 'recap-area', k + 'area', tr('Area restored (m²)'), { keyboardType: 'numeric' });
    b.labels['1356:2958'] = selected?.title || tr('Select an event');
    b.labels['1356:2959'] = eventDate(selected);
    // Planned length is stored in minutes; the recap shows hours.
    b.labels['recap-hours'] = selected?.duration_minutes ? weightText(selected.duration_minutes / 60) : '—';
    b.labels['1356:3016'] = (v[k + 'body'] || '').length + ' / 1000';
    const photos: Photo[] = v[k + 'photos'] ? JSON.parse(v[k + 'photos']) : [];
    action(c, ['1356:3009', '1356:3010'], () =>
      c.run(async () => {
        const added = await pickPhotos(false, 10 - photos.length, 10);
        if (added.length) c.setValue(k + 'photos', JSON.stringify([...photos, ...added]));
      }, true),
    );
    action(c, ['1356:344', '1356:345'], () =>
      c.run(async () => {
        const body = required(v[k + 'body'], 'Nhập nội dung tổng kết.');
        if (body.length < 3 || body.length > 1000) throw new Error('Nhập từ 3 đến 1.000 ký tự cho bài tổng kết.');
        const kg = recapNumber(v[k + 'kg'], 'khối lượng rác');
        const people = attendees.filter((r) => r.status === 'approved').length;
        const area = recapNumber(v[k + 'area'], 'diện tích');
        await withEventPhotos(c.user!.id, photos, async (paths) =>
          result(
            await createEventRecap(eid(), body, {
              total_kg: kg,
              participant_count: people,
              restored_area_m2: area,
              photo_path: paths[0] ?? null,
              photo_paths: paths,
            }),
          ),
        );
        for (const f of ['body', 'kg', 'area', 'photos']) c.setValue(k + f, '');
        c.refresh('recap');
        c.go('1356:3049');
      }, true),
    );
  }

}
