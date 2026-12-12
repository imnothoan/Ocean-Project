import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { Frame } from '../components';
import { EventPreparation } from '../EventPreparation';
import { FlowSection, useLiveData } from '../live';

// Figma 700:264 · Create Event - Step 4
export function CreateEventStep4Screen() {
  const { c } = useLiveData();
  const { actions, fields } = c.binding;
  return (
    <Frame
      toolbar={{ title: 'Create Event', backId: '700:288' }}
      id="700:264"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={126}>
        <Text style={s.label}>{tr('Step 4 of 4')}</Text>
        <View style={s.track} />
        <Text style={s.heading}>{tr('Help everyone prepare')}</Text>
        <Text style={s.label}>{tr('Maximum participants')}</Text>
        <TextInput
          style={s.input}
          testID="700:273"
          accessibilityLabel={tr('Maximum participants')}
          keyboardType="numeric"
          value={fields['700:273'].value}
          placeholder={tr('0 for open capacity')}
          placeholderTextColor="#4e6571"
          onChangeText={fields['700:273'].update}
        />
        <EventPreparation />
        <Text style={s.label}>{tr('Safety notes')}</Text>
        <TextInput
          style={[s.input, s.notes]}
          testID="700:301"
          accessibilityLabel={tr('Safety notes')}
          multiline
          value={fields['700:301'].value}
          placeholder={tr('Avoid sharp objects and hazardous waste.')}
          placeholderTextColor="#4e6571"
          onChangeText={fields['700:301'].update}
        />
        <Pressable
          testID="700:284"
          accessibilityRole="button"
          style={s.action}
          onPress={actions['700:284']}
        >
          <Text style={s.button}>{tr('Publish event')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: '#38aba6' },
  heading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 24, color: '#132f42' },
  label: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#284758' },
  input: {
    minHeight: 48,
    padding: 12,
    fontSize: 17,
    borderWidth: 1,
    borderColor: '#b3cdd6',
    borderRadius: 12,
    color: '#0e3545',
    fontFamily: 'AfacadFlux_400Regular',
  },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  action: {
    minHeight: 48,
    padding: 10,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#046f88',
    justifyContent: 'center',
    marginVertical: 6,
  },
  button: { fontSize: 18, color: '#fff', fontFamily: 'AfacadFlux_700Bold' },
});
