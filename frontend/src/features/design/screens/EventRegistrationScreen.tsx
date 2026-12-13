import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { Frame } from '../components';
import { EventCover } from '../EventCover';
import { FlowSection, useLiveData } from '../live';

const roles = ['Collect waste', 'Sort recyclables', 'Take photos'];

// Figma 258:792 · Event Registration. The confirm button is pinned where the tab bar used to be.
export function EventRegistrationScreen() {
  const { c, data } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const { fields, actions } = c.binding;
  const role = c.values.role || 'Collect waste';
  const input = (node: string, label: string) => {
    const f = fields[node];
    if (!f) return null;
    return (
      <View style={s.group}>
        <Text style={s.label}>{label}</Text>
        <TextInput
          testID={node}
          accessibilityLabel={label}
          placeholder={f.placeholder}
          placeholderTextColor="#a3aeb4"
          value={f.value}
          onChangeText={f.update}
          keyboardType={f.keyboardType}
          autoCapitalize={f.keyboardType === 'email-address' ? 'none' : undefined}
          autoCorrect={false}
          style={s.input}
        />
      </View>
    );
  };
  return (
    <Frame
      toolbar={{ title: 'Event Registration', backId: '258:818' }}
      id="258:792"
      width={393}
      height={852}
      background="#ffffff"
      bottomControls={
        <View style={s.footer}>
          <Pressable
            testID="258:814"
            accessibilityRole="button"
            onPress={() => actions['258:814']?.()}
            style={s.confirm}
          >
            <Text style={s.confirmLabel}>{tr('Confirm registration')}</Text>
          </Pressable>
        </View>
      }
    >
      <FlowSection top={124}>
        <View style={s.card}>
          <EventCover path={event?.cover_path} style={s.cover} />
          <Text style={s.title}>{event?.title || tr('Select an event')}</Text>
          {!!event && (
            <Text style={s.date}>
              {new Date(event.event_date).toLocaleString(uiLocale())}
              {event.location ? ' · ' + event.location : ''}
            </Text>
          )}
        </View>
        <Text style={s.section}>{tr('Participant information')}</Text>
        {input('258:800', tr('Full name'))}
        {input('258:803', tr('Email address'))}
        {input('258:806', tr('Phone number'))}
        <Text style={s.section}>{tr('How would you like to help?')}</Text>
        <View style={s.roles}>
          {roles.map((name) => {
            const selected = role === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => c.setValue('role', name)}
                style={[s.role, selected && s.roleOn]}
              >
                <Text style={[s.roleLabel, selected && s.roleLabelOn]}>{tr(name)}</Text>
              </Pressable>
            );
          })}
        </View>
      </FlowSection>
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  card: { padding: 12, gap: 6, borderRadius: 12, backgroundColor: '#edfbff', borderWidth: 1, borderColor: '#cadbe2' },
  cover: { width: '100%', aspectRatio: 353 / 140, borderRadius: 10 },
  title: { fontFamily: bold, fontSize: 20, lineHeight: 25, color: '#202326' },
  date: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: '#73787d' },
  section: { fontFamily: bold, fontSize: 18, lineHeight: 23, color: '#202326', marginTop: 10 },
  group: { gap: 4 },
  label: { fontFamily: bold, fontSize: 16, color: '#73787d' },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cfdadf',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#202326',
  },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  role: {
    minHeight: 38,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: '#eef3f4',
  },
  roleOn: { backgroundColor: '#43c4d6' },
  roleLabel: { fontFamily: bold, fontSize: 16, color: '#3f596b' },
  roleLabelOn: { color: '#fff' },
  footer: { paddingHorizontal: 20, paddingTop: 8, backgroundColor: '#fff' },
  confirm: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    backgroundColor: '#43c4d6',
  },
  confirmLabel: { color: '#fff', fontFamily: bold, fontSize: 18 },
});
