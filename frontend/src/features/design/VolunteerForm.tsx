import { tr } from '../../i18n/messages';
import { useRef, useState, type ComponentRef } from 'react';
import { Image } from 'expo-image';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { DetailPage } from './DetailPage';
import { useLiveData } from './live';
import { PhoneDatePicker } from './PhoneDatePicker';
import { latestVolunteerBirthday } from './eventDates';

const fields = [
  ['1335:4366', 'Full name', 'default', 'name'],
  ['1335:4370', 'Date of birth', 'default', 'off'],
  ['1335:4375', 'Email', 'email-address', 'email'],
  ['1335:4379', 'Phone number', 'phone-pad', 'tel'],
  ['1335:4383', 'Preferred location', 'default', 'off'],
] as const;
const hours = [
  ['1335:4393', '2-4 hours'],
  ['1335:4397', '4-8 hours'],
  ['1335:4394', '8+ hours'],
] as const;

export function VolunteerForm() {
  const { c } = useLiveData();
  const inputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});
  const [focused, setFocused] = useState('');
  const checked = c.values['application:consent'] === 'yes';
  const motivation = c.binding.fields['1335:4387'];
  return (
    <DetailPage title={tr('Volunteer Application')}>
      <View style={s.form}>
        {fields.map(([id, label, keyboardType, autoComplete], index) => {
          const field = c.binding.fields[id];
          const next = () => inputs.current[fields[index + 1]?.[0] ?? 'reason']?.focus();
          return (
            <View key={id} style={s.field}>
              <Text style={s.label}>{tr(label)}</Text>
              <View style={[s.inputBox, focused === id && s.focused]}>
                <TextInput
                  ref={(input) => {
                    inputs.current[id] = input;
                  }}
                  testID={id}
                  accessibilityLabel={tr(label)}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={next}
                  value={field.value}
                  onChangeText={field.update}
                  placeholder={field.placeholder && tr(field.placeholder)}
                  placeholderTextColor="#73787d"
                  onFocus={() => setFocused(id)}
                  onBlur={() => setFocused('')}
                  keyboardType={keyboardType as KeyboardTypeOptions}
                  autoComplete={autoComplete}
                  autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
                  autoCorrect={false}
                  style={s.input}
                />
                {id === '1335:4370' && (
                  <PhoneDatePicker
                    label={tr(label)}
                    value={field.value}
                    onChange={field.update}
                    maximumDate={latestVolunteerBirthday()}
                  />
                )}
                {keyboardType === 'phone-pad' && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tr('Next field')}
                    testID="volunteer-next-field"
                    style={s.keyAction}
                    onPress={next}
                  >
                    <Text style={s.keyText}>{tr('Next')}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
        <View style={s.field}>
          <Text style={s.label}>{tr('Weekly time commitment')}</Text>
          <View style={s.segments}>
            {hours.map(([id, value]) => {
              const selected = c.values['application:hours'] === value;
              return (
                <Pressable
                  key={id}
                  testID={id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  onPress={c.binding.actions[id]}
                  style={[s.segment, selected && s.selectedSegment]}
                >
                  <Text style={[s.segmentText, selected && s.selectedText]}>{tr(value)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={s.field}>
          <Text style={s.label}>{tr('Why do you want to volunteer?')}</Text>
          <View style={[s.inputBox, s.notes, focused === 'reason' && s.focused]}>
            <TextInput
              ref={(input) => {
                inputs.current.reason = input;
              }}
              testID="1335:4387"
              accessibilityLabel={tr('Why do you want to volunteer?')}
              placeholder={tr('Share your motivation…')}
              placeholderTextColor="#73787d"
              value={motivation.value}
              onChangeText={motivation.update}
              multiline
              maxLength={300}
              onFocus={() => setFocused('reason')}
              onBlur={() => setFocused('')}
              style={[s.input, s.multiline]}
            />
            <View style={s.notesFooter}>
              <Text style={s.counter}>{motivation.value.length}/300</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Finish motivation')}
                testID="volunteer-finish-motivation"
                onPress={() => {
                  inputs.current.reason?.blur();
                  Keyboard.dismiss();
                }}
                style={s.keyAction}
              >
                <Text style={s.keyText}>{tr('Done')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
        <Pressable
          testID="1335:4402"
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          aria-checked={checked}
          onPress={c.binding.actions['1335:4402']}
          style={s.consent}
        >
          {checked ? (
            <Image
              accessible={false}
              source={require('../../../assets/figma/mobile/b76f3.svg')}
              style={s.check}
            />
          ) : (
            <View style={[s.check, s.unchecked]} />
          )}
          <Text style={s.terms}>
            {tr('I confirm the information provided is accurate and agree to the volunteer terms.')}
          </Text>
        </Pressable>
        <Pressable
          testID="1335:4403"
          accessibilityRole="button"
          style={s.submit}
          onPress={c.binding.actions['1335:4403']}
        >
          <Text style={s.buttonText}>{tr('Submit Application')}</Text>
        </Pressable>
      </View>
    </DetailPage>
  );
}

const s = StyleSheet.create({
  notesFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  keyAction: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: { color: '#09667c', fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold' },
  form: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 28,
    backgroundColor: '#f8fafc',
    gap: 16,
  },
  field: { gap: 6 },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 23, color: '#353535' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#d7dce0',
  },
  focused: { borderColor: '#43c4d6', boxShadow: '0 0 0 3px #ddf3f6' },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 18,
    color: '#2b2b2b',
  },
  segments: { flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: '#edf2f6' },
  segment: { flex: 1, minHeight: 44, padding: 4, alignItems: 'center', justifyContent: 'center' },
  selectedSegment: { backgroundColor: '#fff', borderRadius: 10 },
  segmentText: {
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    textAlign: 'center',
    color: '#49535c',
  },
  selectedText: { color: '#017a92', fontFamily: 'AfacadFlux_600SemiBold' },
  notes: { flexDirection: 'column', alignItems: 'stretch', paddingBottom: 6 },
  multiline: { flex: 0, minHeight: 88, textAlignVertical: 'top' },
  counter: {
    textAlign: 'right',
    paddingHorizontal: 14,
    color: '#576973',
    fontSize: 14,
    fontFamily: 'AfacadFlux_400Regular',
  },
  consent: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 10 },
  terms: {
    flex: 1,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    lineHeight: 20,
    color: '#363b40',
  },
  check: { width: 30, height: 30, borderRadius: 15 },
  unchecked: { backgroundColor: '#fff', borderColor: '#889ba5', borderWidth: 1 },
  submit: {
    backgroundColor: '#43c4d6',
    borderRadius: 24,
    minHeight: 60,
    justifyContent: 'center',
    padding: 12,
  },
  buttonText: {
    textAlign: 'center',
    color: '#093944',
    fontSize: 20,
    fontFamily: 'AfacadFlux_700Bold',
  },
});
