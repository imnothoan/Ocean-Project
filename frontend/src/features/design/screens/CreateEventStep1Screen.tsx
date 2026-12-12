import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { EventCover } from '../EventCover';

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
      toolbar={{ title: 'Create event', backId: '258:1249' }}
      id="258:1226"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={126}>
        <Text style={s.label}>{tr('Step 1 of 4')}</Text>
        <View style={s.track}>
          <View style={s.fill} />
        </View>
        <Text style={s.heading}>{tr('Start with an idea')}</Text>
        <Text style={s.label}>{tr('Event name')}</Text>
        <TextInput
          testID="258:1235"
          accessibilityLabel={tr('Event name')}
          style={s.input}
          value={fields['258:1235'].value}
          onChangeText={fields['258:1235'].update}
          placeholder={tr('e.g. Beach cleanup day')}
          placeholderTextColor="#566d79"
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
                style={[s.option, checked && s.on]}
              >
                <Text style={[s.type, checked && s.button]}>{tr(label)}</Text>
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
          style={[s.input, s.notes]}
          multiline
          placeholder={tr('Goals and activity details…')}
          placeholderTextColor="#566d79"
          value={fields['258:1254'].value}
          onChangeText={fields['258:1254'].update}
        />
        <Pressable
          testID="258:1245"
          accessibilityRole="button"
          onPress={actions['258:1245']}
          style={s.action}
        >
          <Text style={s.cta}>{tr('Continue')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: '#d9e1e4' },
  fill: { height: 4, borderRadius: 2, backgroundColor: '#38aba6', width: '25%' },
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
  options: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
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
    backgroundColor: '#103a4b',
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
