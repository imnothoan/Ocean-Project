import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales, useLocales } from 'expo-localization';
import { deviceLanguage } from './messages';
import { languagePreferences } from './preferences';

export const languages = languagePreferences(
  AsyncStorage,
  deviceLanguage(getLocales().map((l) => l.languageTag)),
);

export function useLanguage() {
  return useSyncExternalStore(languages.subscribe, languages.read, languages.read);
}

export function useAppLanguage() {
  const locales = useLocales();
  const device = deviceLanguage(locales.map((l) => l.languageTag));
  useEffect(() => {
    void languages.hydrate();
  }, []);
  useEffect(() => {
    languages.updateDevice(device);
  }, [device]);
  return useLanguage();
}
