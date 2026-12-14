import { StyleSheet, Text, TextInput, View } from 'react-native';
import { PinnedAction, StepHeader, k } from '../EventFormKit';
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
      toolbar={{ title: 'Create Event', backId: '700:288', back: () => c.go('564:290') }}
      id="700:264"
      width={393}
      height={852}
      background="#fff"
      header={<StepHeader step={4} title={tr('Help everyone prepare')} />}
      bottomControls={<PinnedAction testID="700:284" label={tr('Publish event')} onPress={actions['700:284']} />}
    >
      <FlowSection top={124}>
        <EventPreparation />
        <Text style={s.label}>{tr('Safety notes')}</Text>
        <TextInput
          style={[k.field, k.notes]}
          testID="700:301"
          accessibilityLabel={tr('Safety notes')}
          multiline
          value={fields['700:301'].value}
          placeholder={tr('Avoid sharp objects and hazardous waste.')}
          placeholderTextColor="#627680"
          onChangeText={fields['700:301'].update}
        />
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  label: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#314e5b' },
});
