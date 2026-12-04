import { type Language, type LanguagePreference, setMessageLanguage } from './messages';

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
const key = 'bluecitizen.language';

export function languagePreferences(storage: Storage, initialDevice: Language) {
  let device = initialDevice;
  let preference: LanguagePreference = 'device';
  let snapshot = { preference, language: device, saveFailed: false } as {
    preference: LanguagePreference;
    language: Language;
    saveFailed: boolean;
  };
  let revision = 0;
  let hydration: Promise<void> | undefined;
  let writing = Promise.resolve();
  const listeners = new Set<() => void>();
  function publish(failed = false) {
    const language = preference === 'device' ? device : preference;
    setMessageLanguage(language);
    if (
      preference === snapshot.preference &&
      language === snapshot.language &&
      failed === snapshot.saveFailed
    )
      return;
    snapshot = { preference, language, saveFailed: failed };
    for (const notify of listeners) notify();
  }
  publish();
  return {
    read: () => snapshot,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    hydrate() {
      hydration ??= storage
        .getItem(key)
        .then((saved) => {
          if (revision === 0 && (saved === 'en' || saved === 'vi')) {
            preference = saved;
            publish();
          }
        })
        .catch(() => {});
      return hydration;
    },
    updateDevice(next: Language) {
      device = next;
      publish(snapshot.saveFailed);
    },
    choose(next: LanguagePreference) {
      const request = ++revision;
      preference = next;
      publish();
      writing = writing
        .then(() => storage.setItem(key, next))
        .catch(() => {
          if (revision === request) publish(true);
        });
      return writing;
    },
  };
}
