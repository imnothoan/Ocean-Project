import { tr, uiLocale } from '../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import SystemDatePicker from './SystemDatePicker';
import { localDateKey, localTime, parseLocalDate } from './eventDates';

export function PhoneDatePicker({
  label,
  mode = 'date',
  value,
  onChange,
  minimumDate,
  maximumDate,
  displayValue = false,
  row,
}: {
  label: string;
  mode?: 'date' | 'time';
  value: string;
  onChange: (value: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  displayValue?: boolean;
  // Icon first, then a read-only field; the whole row opens the picker.
  row?: { text: string; placeholder: string };
}) {
  const [draft, setDraft] = useState<Date | null>(null);
  const insets = useSafeAreaInsets();
  function open() {
    Keyboard.dismiss();
    const today = new Date();
    const current =
      mode === 'date'
        ? parseLocalDate(value)
        : /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
          ? new Date(localDateKey(today) + 'T' + value)
          : undefined;
    let start = current ?? maximumDate ?? today;
    if (minimumDate && start < minimumDate) start = minimumDate;
    if (maximumDate && start > maximumDate) start = maximumDate;
    setDraft(start);
  }
  function confirm(date: Date) {
    onChange(mode === 'date' ? localDateKey(date) : localTime(date));
    setDraft(null);
  }
  const picker = draft && (
    <SystemDatePicker
      label={label}
      value={draft}
      mode={mode}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onChange={Platform.OS === 'android' ? confirm : setDraft}
      onDismiss={() => setDraft(null)}
    />
  );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Choose {value}', { value: label.toLowerCase() })}
        onPress={open}
        accessibilityValue={displayValue ? {text:value} : undefined}
        style={[s.trigger, displayValue && s.valueTrigger, row && s.rowTrigger]}
      >
        {displayValue && (
          <Text style={s.valueText}>
            {mode === 'date' ? parseLocalDate(value)?.toLocaleDateString(uiLocale()) || value : value}
          </Text>
        )}
        {mode === 'date' ? (
          <Image
            source={require('../../../assets/figma/mobile/b3cc9.svg')}
            style={s.icon}
            contentFit="contain"
            accessible={false}
          />
        ) : (
          !displayValue && (
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#09667c" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx={12} cy={12} r={9} />
              <Path d="M12 7v5l3.2 2" />
            </Svg>
          )
        )}
        {row && (
          <View style={s.rowField}>
            <Text style={[s.rowText, !row.text && s.rowPlaceholder]}>{row.text || row.placeholder}</Text>
          </View>
        )}
      </Pressable>
      {Platform.OS === 'android'
        ? picker
        : !!draft && (
            <Modal visible transparent animationType="slide" onRequestClose={() => setDraft(null)}>
              <View style={s.scrim}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('Dismiss picker')}
                  onPress={() => setDraft(null)}
                  style={StyleSheet.absoluteFill}
                />
                <View
                  style={[s.sheet, { paddingBottom: Math.max(16, insets.bottom) }]}
                  accessibilityViewIsModal
                >
                  <Text style={s.title}>{label}</Text>
                  {picker}
                  <View style={s.row}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setDraft(null)}
                      style={s.secondary}
                    >
                      <Text style={s.action}>{tr('Cancel')}</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => confirm(draft)}
                      style={s.primary}
                    >
                      <Text style={s.white}>{tr('Use {mode}', { mode: tr(mode) })}</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </Modal>
          )}
    </>
  );
}
const s = StyleSheet.create({
  rowTrigger: { flexDirection: 'row', gap: 12, marginHorizontal: 12, alignSelf: 'stretch', minWidth: 0, minHeight: 48, justifyContent: 'flex-start' },
  rowField: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#cbdbdf',
    borderRadius: 10,
    backgroundColor: '#edfbff',
  },
  rowText: { fontSize: 17, color: '#1c3540', fontFamily: 'AfacadFlux_400Regular' },
  rowPlaceholder: { color: '#627680' },
  valueTrigger: {width:'auto', minWidth:78, flexGrow:1, gap:8, flexDirection:'row', paddingHorizontal:12, borderWidth:1, borderColor:'#c9d5de', borderRadius:10},
  valueText: {fontFamily:'AfacadFlux_500Medium',fontSize:16,color:'#173947'},
  trigger: { minWidth: 46, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 24, height: 24 },
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(9,30,43,0.4)' },
  sheet: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
    backgroundColor: '#fff',
  },
  title: { fontFamily: 'AfacadFlux_700Bold', color: '#193a49', fontSize: 22 },
  row: { flexDirection: 'row', gap: 10 },
  secondary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8f5f8',
  },
  primary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#087b94',
  },
  action: { fontFamily: 'AfacadFlux_600SemiBold', color: '#09667c', fontSize: 16 },
  white: { fontFamily: 'AfacadFlux_700Bold', color: '#fff', fontSize: 16 },
});
