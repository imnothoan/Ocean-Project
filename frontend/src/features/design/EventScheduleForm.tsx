import { tr } from '../../i18n/messages';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PhoneDatePicker } from './PhoneDatePicker';
import { EventCampaignOptions } from './EventPledgeCampaign';
import { Frame } from './components';
import { FlowSection, SmallButton, useLiveData } from './live';
import ReportLocationMap from './ReportLocationMap';
import { currentMapLocation } from './FilterPanels';
import { eventCoordinates, formatCoordinates } from './reportLocation';
import { localDateKey, localTime } from './eventDates';

export function EventScheduleForm({ edit = false }: { edit?: boolean }) {
  const { c, data } = useLiveData();
  const v = c.values;
  const event = edit ? data.events.find((e) => e.id === v.eventId) : undefined;
  const key = (create: string, update: string) => (edit ? update : create);
  const pointKey = key('eventPoint', 'editPoint'),
    placeKey = key('eventPlace', 'editPlace'),
    difficultyKey = key('eventDifficultyDraft', 'editDifficulty');
  const stored = event && eventCoordinates(event);
  const point = v[pointKey] ?? (stored ? formatCoordinates(stored) : '');
  const date = event ? new Date(event.event_date) : undefined;
  function input(
    label: string,
    k: string,
    placeholder: string,
    defaultValue = '',
    numeric = false,
    pick?: 'date' | 'time',
  ) {
    return (
      <View style={{ gap: 4 }}>
        <Text style={s.label}>{tr(label)}</Text>
        <View style={s.inputRow}>
          <TextInput
            accessibilityLabel={tr(label)}
            style={[s.field, { flex: 1, minWidth: 0 }]}
            value={v[k] ?? defaultValue}
            placeholder={tr(placeholder)}
            placeholderTextColor="#627680"
            keyboardType={numeric ? 'numeric' : 'default'}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
            onChangeText={(t) => c.setValue(k, t)}
          />
          {pick && (
            <PhoneDatePicker
              label={tr(label)}
              mode={pick}
              value={v[k] ?? defaultValue}
              minimumDate={pick === 'date' && !edit ? new Date() : undefined}
              onChange={(text) => c.setValue(k, text)}
            />
          )}
        </View>
      </View>
    );
  }
  function pin(value: string) {
    c.setValue(pointKey, value);
    const place = v[placeKey] ?? event?.location ?? '';
    if (!place.trim() || place === point) c.setValue(placeKey, value);
  }
  const save = edit ? '564:454' : '258:1298';
  return (
    <Frame id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={69}>
        <View style={s.header}>
          <SmallButton label={tr('Back')} onPress={c.back} />
          <Text style={s.title}>{edit ? tr('Edit event') : tr('Create event')}</Text>
        </View>
        {(!edit || event) && (
          <>
            {!edit && (
              <>
                <Text style={s.label}>{tr('Step 2 of 4')}</Text>
                <View style={s.track}>
                  <View style={s.fill} />
                </View>
                <Text style={s.title}>{tr('Set the place and time')}</Text>
              </>
            )}
            {edit && input('Event name', 'editName', 'Event name', event?.title)}
            {input('Location', placeKey, 'Place or street address', event?.location)}
            <View style={s.map}>
              <ReportLocationMap location={point} onPick={(p) => pin(formatCoordinates(p))} />
            </View>
            <Text style={s.body}>
              {point ? tr('Map pin · {point}', { point }) : tr('Tap the map to place the event pin.')}
            </Text>
            <View style={s.row}>
              <SmallButton
                label={tr('Use my location')}
                onPress={() => c.run(async () => pin(await currentMapLocation()))}
              />
              {!!point && (
                <SmallButton
                  label={tr('Remove pin')}
                  onPress={() => {
                    c.setValue(pointKey, '');
                    if ((v[placeKey] ?? event?.location) === point) c.setValue(placeKey, '');
                  }}
                />
              )}
            </View>
            {input(
              'Event date',
              key('eventDate', 'editDate'),
              'YYYY-MM-DD',
              date ? localDateKey(date) : '',
              false,
              'date',
            )}
            {input(
              'Start time',
              key('eventTime', 'editTime'),
              'HH:mm',
              date ? localTime(date) : '',
              false,
              'time',
            )}
            {!edit
              ? input('Duration in minutes', 'duration', 'Optional', '', true)
              : input(
                  'Maximum participants',
                  'editCapacity',
                  '0 for open capacity',
                  String(event?.capacity ?? 0),
                  true,
                )}
            <Text style={s.label}>{tr('Difficulty')}</Text>
            <View style={s.row}>
              {['Easy', 'Moderate', 'Advanced'].map((level) => {
                const picked = (v[difficultyKey] ?? event?.difficulty) === level;
                return (
                  <SmallButton
                    key={level}
                    label={tr(level)}
                    selected={picked}
                    onPress={() => c.setValue(difficultyKey, picked ? '' : level)}
                  />
                );
              })}
            </View>
            {edit && (
              <>
                <Text style={s.label}>{tr('Pledge campaign')}</Text>
                <EventCampaignOptions
                  value={v.editCampaign ?? event?.pledge_campaign_id ?? ''}
                  onChange={(id) => c.setValue('editCampaign', id)}
                />
              </>
            )}
            <Pressable
              testID={save}
              accessibilityRole="button"
              onPress={c.binding.actions[save]}
              style={s.cta}
            >
              <Text style={s.ctaText}>{edit ? tr('Save changes') : tr('Continue')}</Text>
            </Pressable>
          </>
        )}
        {edit && !event && (
          <Text style={s.body}>{tr('Choose an event you organize to edit its details.')}</Text>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  header: { flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 24, fontFamily: 'AfacadFlux_700Bold', color: '#152a34' },
  label: { fontSize: 17, fontFamily: 'AfacadFlux_600SemiBold', color: '#314e5b' },
  body: { fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_400Regular', color: '#49606a' },
  track: { height: 4, backgroundColor: '#d9e1e4', borderRadius: 2 },
  fill: { backgroundColor: '#76d0c1', height: 4, width: '50%' },
  field: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#cbdbdf',
    borderRadius: 10,
    backgroundColor: '#edfbff',
    fontSize: 17,
    color: '#1c3540',
    fontFamily: 'AfacadFlux_400Regular',
  },
  map: { height: 155, borderRadius: 12, overflow: 'hidden', backgroundColor: '#eaf8fb' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cta: {
    marginVertical: 6,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#087f96',
  },
  ctaText: { color: '#fff', fontSize: 18, fontFamily: 'AfacadFlux_700Bold' },
});
