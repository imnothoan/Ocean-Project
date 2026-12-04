import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, type LanguagePreference } from '../../i18n/messages';
import { languages, useLanguage } from '../../i18n/useLanguage';
import { SlidingSheet } from './SlidingSheet';

const options: readonly LanguagePreference[] = ['device', 'vi', 'en'];
const names = { en: 'English', vi: 'Tiếng Việt' };

export function LanguageSettings({ fromAuth = false }: { fromAuth?: boolean }) {
  const { preference, language, saveFailed } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        testID="language-settings"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={tr('Settings') + ', ' + tr('App language') + ', ' + names[language]}
        onPress={() => setOpen(true)}
        style={[s.row, fromAuth && s.compact]}
      >
        <Image
          source={require('../../../assets/figma/mobile/a54be.svg')}
          style={StyleSheet.absoluteFill}
          accessible={false}
          contentFit="fill"
        />
        <Text style={s.title}>{tr(fromAuth ? 'Language' : 'Settings')}</Text>
        <Text style={s.value}>{names[language]}</Text>
        <Image
          source={require('../../../assets/figma/mobile/6e0d0.svg')}
          style={s.chevron}
          accessible={false}
          contentFit="contain"
        />
      </Pressable>
      {open && (
        <SlidingSheet
          id="language-settings"
          title={tr('App language')}
          edge="bottom"
          onClose={() => setOpen(false)}
        >
          {() => (
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={tr('App language')}
              style={s.choices}
            >
              {options.map((option) => {
                const selected = preference === option;
                return (
                  <Pressable
                    key={option}
                    testID={'language-' + option}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    aria-checked={selected}
                    onPress={() => void languages.choose(option)}
                    style={[s.choice, selected && s.selected]}
                  >
                    <Text
                      accessibilityLanguage={option === 'device' ? undefined : option}
                      style={s.title}
                    >
                      {option === 'device' ? tr('Use device language') : names[option]}
                    </Text>
                    <View accessible={false} style={[s.radio, selected && s.checked]} />
                  </Pressable>
                );
              })}
              {saveFailed && (
                <Text accessibilityRole="alert" style={s.error}>
                  {tr('Could not save your choice. Tap the language again to retry.')}
                </Text>
              )}
            </View>
          )}
        </SlidingSheet>
      )}
    </>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#fff',
  },
  chevron: { width: 7, height: 12 },
  compact: { marginBottom: 16 },
  title: { flexShrink: 1, color: '#193a4a', fontSize: 16, fontWeight: '600' },
  value: { marginLeft: 'auto', color: '#096477', fontSize: 16, fontWeight: '600' },
  choices: { gap: 8, paddingBottom: 8 },
  choice: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#c8dce1',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  selected: { backgroundColor: '#edfbff', borderColor: '#08758e' },
  radio: { width: 20, height: 20, borderWidth: 1, borderColor: '#718791', borderRadius: 10 },
  checked: { borderWidth: 6, borderColor: '#08758e', backgroundColor: '#fff' },
  error: { color: '#923127', fontSize: 15 },
});
