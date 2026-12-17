import { Alert, Platform } from 'react-native';
import { tr } from '../../i18n/messages';
import { eventStart } from './eventDates';
import { required, type Values } from './workflow';
import { fundraiserDraft } from './vietqr';

// The four create-event steps, in order.
export const stepFrames = ['258:1226', '258:1279', '708:684', '700:264'] as const;

// Throws a readable message when a step still misses what it needs before moving on.
export function checkStep(step: number, v: Values) {
  if (step === 1) required(v.eventName, 'Nhập tên sự kiện.');
  if (step === 2) {
    required(v.eventPlace, 'Nhập địa điểm.');
    const start = eventStart(v.eventDate || '', v.eventTime || '');
    if (start.getTime() <= Date.now()) throw new Error('Chọn một thời điểm trong tương lai.');
    const capacity = Number(v.capacity || 0);
    if (!Number.isSafeInteger(capacity) || capacity < 0)
      throw new Error('Số chỗ cần là số nguyên từ 0 trở lên.');
  }
  // Donations are optional: a blank form means no fundraiser.
  if (step === 3) fundraiserDraft(v, 'fund');
}

export function showAlert(title: string, message: string) {
  if (Platform.OS === 'web') globalThis.alert?.(title + '\n\n' + message);
  else Alert.alert(title, message);
}

// Like checkStep, but tells the person with an alert. Returns whether the step is complete.
export function alertStep(step: number, v: Values) {
  try {
    checkStep(step, v);
    return true;
  } catch (e) {
    showAlert(tr('Missing information'), tr(e instanceof Error ? e.message : 'Complete the required fields.'));
    return false;
  }
}
