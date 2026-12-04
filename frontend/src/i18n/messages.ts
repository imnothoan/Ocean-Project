import english from './en.json';
import vietnamese from './vi.json';

export type Language = 'en' | 'vi';
export type LanguagePreference = Language | 'device';

export function deviceLanguage(tags: readonly string[]): Language {
  for (const tag of tags) {
    const base = tag.toLowerCase().split(/[-_]/)[0];
    if (base === 'vi' || base === 'en') return base;
  }
  return 'en';
}

const catalogs: Record<Language, Record<string, string>> = { en: english, vi: vietnamese };
let current: Language = 'en';

export function setMessageLanguage(language: Language) {
  current = language;
}

export function uiLocale() {
  return current === 'vi' ? 'vi-VN' : 'en-US';
}

/** Select a published edition. Records without an edition retain their original wording. */
export function edition(original: string, vietnamese?: string | null) {
  return current === 'vi' && vietnamese ? vietnamese : original;
}

/** Pass app-authored copy here. Names, member posts and other record values are interpolation arguments. */
export function tr(source: string, values?: Readonly<Record<string, string | number>>) {
  const message = catalogs[current][source] ?? source;
  if (!values) return message;
  return message.replace(/\{(\w+)\}/g, (token, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : token,
  );
}

export function trCount(count: number, singular: string, plural: string) {
  return tr(count === 1 ? singular : plural, { count });
}
