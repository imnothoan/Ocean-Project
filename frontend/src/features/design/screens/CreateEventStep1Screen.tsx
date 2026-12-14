import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { EventCover } from '../EventCover';
import { PinnedAction, StepHeader, k } from '../EventFormKit';

const types = [
  ['258:1239', 'Cleanup'],
  ['258:1241', 'Education'],
  ['258:1243', 'Rescues'],
] as const;

// Figma 258:1226 · Create Event - Step 1
export function CreateEventStep1Screen() {
  const { c } = useLiveData();
  const { fields, actions, images } = c.binding;
  const cover = images['258:1256'];
  return (
    <Frame
      toolbar={{ title: 'Create event', backId: '258:1249', back: () => c.go('564:290') }}
      id="258:1226"
      width={393}
      height={852}
      background="#fff"
      header={<StepHeader step={1} title={tr('Start with an idea')} />}
      bottomControls={<PinnedAction testID="258:1245" label={tr('Continue')} onPress={actions['258:1245']} />}
    >
      <FlowSection top={124}>
        <Text style={s.label}>{tr('Event name')}</Text>
        <TextInput
          testID="258:1235"
          accessibilityLabel={tr('Event name')}
          style={k.field}
          value={fields['258:1235'].value}
          onChangeText={fields['258:1235'].update}
          placeholder={tr('e.g. Beach cleanup day')}
          placeholderTextColor="#627680"
          returnKeyType="done"
        />
        <Text style={s.label}>{tr('Activity type')}</Text>
        <View accessibilityRole="radiogroup" style={s.options}>
          {types.map(([id, label]) => {
            const checked = (c.values.activityType || 'Cleanup') === label;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                testID={id}
                onPress={actions[id]}
                style={[k.wide, checked && k.wideOn]}
              >
                <Text style={[k.wideLabel, checked && k.wideLabelOn]}>{tr(label)}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={s.caption}>
          <Text style={s.label}>{tr('Event image')}</Text>
          {!!cover && (
            <Pressable
              accessibilityRole="button"
              onPress={() => c.setValue('eventPhoto', '')}
              style={s.remove}
            >
              <Text style={s.link}>{tr('Remove event photo')}</Text>
            </Pressable>
          )}
        </View>
        <Pressable
          testID="258:1256"
          accessibilityRole="button"
          accessibilityLabel={tr('Choose event photo')}
          onPress={actions['258:1256']}
        >
          {cover ? (
            <Image source={{ uri: cover }} style={s.cover} contentFit="cover" />
          ) : (
            <EventCover style={s.cover} />
          )}
          <View style={s.change}>
            <Text style={s.button}>{tr('Choose event photo')}</Text>
          </View>
        </Pressable>
        <Text style={s.label}>{tr('Description')}</Text>
        <TextInput
          testID="258:1254"
          accessibilityLabel={tr('Description')}
          style={[k.field, k.notes]}
          multiline
          placeholder={tr('Goals and activity details…')}
          placeholderTextColor="#627680"
          value={fields['258:1254'].value}
          onChangeText={fields['258:1254'].update}
        />
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: '#d9e1e4' },
  fill: { height: 4, borderRadius: 2, backgroundColor: '#38aba6', width: '25%' },
  heading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 24, color: '#152a34' },
  label: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#314e5b' },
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
  options: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  option: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 17,
    backgroundColor: '#eaf4f7',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: '#046f88' },
  type: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#174559' },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  cover: { height: 145, borderRadius: 15, width: '100%' },
  change: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(16,36,53,0.78)',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  remove: { justifyContent: 'center', minHeight: 44 },
  link: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#963441' },
  button: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#fff' },
  action: {
    minHeight: 48,
    padding: 10,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#046f88',
    justifyContent: 'center',
    marginVertical: 6,
  },
  cta: { fontSize: 18, color: '#fff', fontFamily: 'AfacadFlux_700Bold' },
});
