import { uiLocale } from '../../i18n/messages';
import { localDateKey, localTime, parseLocalDate } from './eventDates';

export function observationInstant(day?: string, time?: string, now = new Date()) {
  if (!day && !time) return undefined;
  const observed = new Date(day + 'T' + time);
  if (
    !day ||
    !time ||
    !parseLocalDate(day) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !Number.isFinite(observed.getTime()) ||
    localDateKey(observed) !== day ||
    localTime(observed) !== time
  ) {
    throw new Error('Choose a valid observation date and time.');
  }
  if (observed > now) throw new Error('The observation cannot be in the future.');
  return observed.toISOString();
}

export function observedDate(details: Record<string, string> | undefined, createdAt: string) {
  const day = details?.observedOn;
  return day && parseLocalDate(day) ? day : createdAt;
}

export function observationLabel(value?: string) {
  if (!value) return '';
  // Early versions accepted free text in the author's locale.
  if (!/^\d{4}-\d{2}-\d{2}T.*Z$/.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(uiLocale()) : value;
}
