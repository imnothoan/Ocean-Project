import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { updateEvent } from '../../../lib/services';
import { CodeDialog } from '../CheckInTools';
import { Frame } from '../components';
import { EventCover } from '../EventCover';
import { eventPhase } from '../eventPhase';
import { withEventPhoto } from '../eventPhotos';
import { FlowSection, useLiveData } from '../live';
import { pickPhoto } from '../media';
import { result } from '../workflow';

// Figma 258:1389 · Event Manage. The edit and end controls stay pinned under the scrolling content.
export function EventManageScreen() {
  const { c, data } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const people = data.registrations.filter((r) => r.event_id === event?.id);
  const stats = [
    { label: 'Registered', value: people.length, color: '#0186a8' },
    { label: 'Confirmed', value: people.filter((r) => r.status === 'approved').length, color: '#178b72' },
    { label: 'Pending', value: people.filter((r) => r.status === 'pending').length, color: '#fdbd4a' },
  ];
  const { actions, labels } = c.binding;
  const ended = !!event && eventPhase(event) === 'ended';
  const recapped = data.recaps.some((r) => r.event_id === event?.id);
  const owner = !!event && !!c.user && event.owner_id === c.user.id;
  const progress: Array<[string, string, boolean, (() => void) | undefined]> = [
    ['Event information', 'Complete', true, undefined],
    ['Meeting point', 'Complete', !!event?.location, undefined],
    [
      'Items checklist',
      event?.preparation?.length ? 'Complete' : 'In progress',
      !!event?.preparation?.length,
      undefined,
    ],
    ['Check-in code', tr('Show QR or share code'), true, actions['258:1415']],
    ...(owner
      ? [['Donations', 'Confirm transfers and see the total', true, () => c.go('event-donations')] as [string, string, boolean, () => void]]
      : []),
  ];
  function changePhoto() {
    if (!event || !owner || !c.user) return;
    c.run(async () => {
      const photo = await pickPhoto(false);
      if (!photo) return;
      await withEventPhoto(c.user!.id, photo, async (path) => {
        result(await updateEvent(event.id, { cover_path: path }));
      });
      c.refresh('event');
    }, true);
  }
  return (
    <Frame
      toolbar={{ title: 'Manage Event', backId: '258:1421', shortcut: { id: '258:1424', kind: 'chat' } }}
      id="258:1389"
      width={393}
      height={852}
      background="#ffffff"
      bottomControls={
        <View style={s.footer}>
          {ended ? (
            <Pressable
              accessibilityRole="button"
              disabled={!owner}
              onPress={() => c.go(recapped ? '1356:3049' : '1356:310')}
              style={[s.edit, !owner && s.disabled]}
            >
              <Text style={s.editLabel}>{recapped ? tr('View recap') : tr('Post recap')}</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={!owner}
                onPress={() => actions['1356:2950']?.()}
                style={[s.edit, !owner && s.disabled]}
              >
                <Text style={s.editLabel}>{tr('Edit event')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!owner}
                onPress={() => actions['258:1418']?.()}
                style={[s.end, !owner && s.disabled]}
              >
                <Text style={s.endLabel}>{labels['258:1418'] || tr('Delete event')}</Text>
              </Pressable>
            </>
          )}
        </View>
      }
    >
      <FlowSection top={124}>
        <View>
          <EventCover path={event?.cover_path} style={s.cover} />
          {owner && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Change event photo')}
              onPress={changePhoto}
              style={s.change}
            >
              <Text style={s.changeLabel}>{tr('Change photo')}</Text>
            </Pressable>
          )}
        </View>
        <Text accessibilityRole="header" style={s.name}>
          {event?.title || tr('Your event')}
        </Text>
        {!!event && (
          <Text style={s.date}>
            {new Date(event.event_date).toLocaleString(uiLocale())}
            {ended ? ' · ' + tr('Event ended') : ''}
          </Text>
        )}
        <View style={s.stats}>
          {stats.map((stat) => (
            <Pressable
              key={stat.label}
              accessibilityRole="button"
              accessibilityLabel={tr(stat.label) + ': ' + stat.value}
              onPress={() => c.go('1356:347')}
              style={s.stat}
            >
              <Text style={[s.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={s.statLabel}>{tr(stat.label)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.section}>{tr('Preparation progress')}</Text>
        {progress.map(([title, detail, done, press]) => (
          <Pressable
            key={title}
            accessibilityRole={press ? 'button' : undefined}
            disabled={!press}
            onPress={press}
            style={s.item}
          >
            <View style={{ flex: 1 }}>
              <Text style={[s.itemTitle, !done && s.todo]}>{tr(title)}</Text>
              <Text style={s.itemDetail}>{tr(detail)}</Text>
            </View>
          </Pressable>
        ))}
      </FlowSection>
      <CodeDialog />
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 353 / 150, borderRadius: 12 },
  change: {
    position: 'absolute',
    left: 8,
    top: 8,
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(16,36,53,0.78)',
  },
  changeLabel: { color: '#fff', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15 },
  name: { fontFamily: bold, fontSize: 28, lineHeight: 34, color: '#202326', marginTop: 4 },
  date: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, lineHeight: 20, color: '#73787d' },
  stats: { flexDirection: 'row', gap: 10, marginTop: 8 },
  stat: {
    flex: 1,
    minHeight: 80,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#edfbff',
    borderWidth: 1,
    borderColor: '#cadbe2',
  },
  statValue: { fontFamily: bold, fontSize: 26, lineHeight: 32, textAlign: 'center' },
  statLabel: { fontFamily: bold, fontSize: 16, lineHeight: 20, color: '#73787d', textAlign: 'center' },
  section: { fontFamily: bold, fontSize: 17, lineHeight: 22, color: '#73787d', marginTop: 12 },
  item: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#edfbff',
  },
  itemTitle: { fontFamily: bold, fontSize: 16, lineHeight: 21, color: '#0186a8' },
  todo: { color: '#73787d' },
  itemDetail: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: '#73787d' },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 10, backgroundColor: '#fff' },
  edit: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    backgroundColor: '#43c4d6',
  },
  editLabel: { color: '#fff', fontFamily: bold, fontSize: 18 },
  end: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    backgroundColor: '#f5cbc8',
  },
  endLabel: { color: '#d4381a', fontFamily: bold, fontSize: 18 },
  disabled: { opacity: 0.45 },
});
