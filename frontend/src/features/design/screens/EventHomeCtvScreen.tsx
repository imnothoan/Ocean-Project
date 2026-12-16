import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { updateEvent, type OceanEvent } from '../../../lib/services';
import { PhoneTabPage } from '../components';
import { EventCover } from '../EventCover';
import { DEFAULT_EVENT_MINUTES, eventPhase, type EventPhase } from '../eventPhase';
import { organizerEvents, organizerFilterKeys } from '../eventFilters';
import { useLiveData } from '../live';
import { BrandHeader, SearchRow } from '../ScreenHeader';
import { result } from '../workflow';

// Figma 564:290 · Event Home - CTV
type Phase = EventPhase;
const phase = eventPhase;
const DEFAULT_MINUTES = DEFAULT_EVENT_MINUTES;
const chips: Record<Phase, { label: string; bg: string; color: string }> = {
  upcoming: { label: 'Upcoming', bg: '#d6ecf7', color: '#1c5d80' },
  ongoing: { label: 'Ongoing', bg: '#e8f6ec', color: '#2d7a4b' },
  ended: { label: 'Ended', bg: '#f7897a', color: '#ffffff' },
};

export function EventHomeCtvScreen() {
  const { c, data, loading } = useLiveData();
  const v = c.values;
  const now = Date.now();
  const status = v.organizerStatus || '';
  const group = data.profile.display_name;
  const approved = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of data.registrations) {
      if (row.status === 'approved') counts.set(row.event_id, (counts.get(row.event_id) ?? 0) + 1);
    }
    return (id: string) => counts.get(id) ?? 0;
  }, [data.registrations]);
  const recappedEvents = useMemo(() => new Set(data.recaps.map(row => row.event_id)), [data.recaps]);
  const active = organizerFilterKeys.some((k) => !!v[k]);
  const list = organizerEvents(
    data.events.filter((e) => e.owner_id === c.user?.id),
    v,
    approved,
  );
  const open = (e: OceanEvent, to: string) => {
    c.setValue('eventId', e.id);
    c.go(to);
  };
  const end = (e: OceanEvent) =>
    c.run(async () => {
      if (v.endConfirm !== e.id) {
        c.setValue('endConfirm', e.id);
        return;
      }
      result(await updateEvent(e.id, { ended_at: new Date().toISOString() }));
      c.setValue('endConfirm', '');
      c.refresh('event');
    }, true);
  return (
    <PhoneTabPage
      id="564:290"
      header={
        <BrandHeader>
          <SearchRow
            id="organizer-search"
            label={tr('Search your events')}
            placeholder={tr('Search locations, pollution, wildlife…')}
            value={v.organizerSearch}
            change={(text) => c.setValue('organizerSearch', text)}
            filter={{
              id: 'organizer-filter',
              label: tr('Event filters'),
              active,
              open: () => c.go('564:500'),
            }}
          />
        </BrandHeader>
      }
    >
      {list.map((e) => {
        const p = phase(e, now);
        const chip = chips[p];
        const start = new Date(e.event_date);
        const finish = new Date(start.getTime() + (e.duration_minutes || DEFAULT_MINUTES) * 60000);
        const time = (d: Date) =>
          d.toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit', hour12: false });
        const joined = approved(e.id);
        const ratio = e.capacity > 0 ? Math.min(1, joined / e.capacity) : 0;
        const done = p === 'ended';
        const recapped = recappedEvents.has(e.id);
        const confirming = v.endConfirm === e.id;
        return (
          <View key={e.id} style={s.card}>
            <View style={s.top}>
              <EventCover path={e.cover_path} style={s.cover} />
              <View style={s.info}>
                <Text numberOfLines={2} style={s.title}>
                  {e.title}
                </Text>
                {!!group && <Text style={s.group}>{group}</Text>}
                <Text style={s.line}>
                  🕒 {start.toLocaleDateString(uiLocale(), { weekday: 'short', month: 'numeric', day: 'numeric' })} ·{' '}
                  {time(start)}–{time(finish)}
                </Text>
                <Text numberOfLines={1} style={s.line}>
                  📍 {e.location}
                </Text>
              </View>
              <View style={[s.chip, { backgroundColor: chip.bg }]}>
                <Text style={[s.chipText, { color: chip.color }]}>{tr(chip.label)}</Text>
              </View>
            </View>
            <Text style={s.count}>
              {joined}/{e.capacity} {tr('volunteers')} · {data.checkinCounts[e.id] ?? 0} {tr('checked in')}
            </Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${ratio * 100}%` }]} />
            </View>
            <View style={s.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => open(e, done ? (recapped ? '1356:3049' : '1356:310') : '258:1389')}
                style={[s.button, s.primary, done && s.muted]}
              >
                <Text style={s.primaryText}>{done ? (recapped ? tr('View Recap') : tr('Post Recap')) : tr('Manage Event')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => (done ? open(e, '258:735') : end(e))}
                style={[s.button, s.secondary]}
              >
                <Text style={s.secondaryText}>
                  {done ? tr('View Event') : confirming ? tr('Confirm end event') : tr('End Event')}
                </Text>
              </Pressable>
            </View>
          </View>
        );
      })}
      {!list.length && <Text style={s.hint}>{loading ? tr('Loading events…') : tr('No events here yet.')}</Text>}
    </PhoneTabPage>
  );
}

const s = StyleSheet.create({
  hint: { color: '#405a68', fontSize: 15, fontFamily: 'AfacadFlux_400Regular' },
  card: {
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#cfd8dc',
    borderRadius: 14,
    backgroundColor: '#fff',
  },
  top: { flexDirection: 'row', gap: 12 },
  cover: { width: 88, height: 88, borderRadius: 4 },
  info: { flex: 1, gap: 2, paddingRight: 56 },
  title: { fontSize: 18, lineHeight: 22, fontFamily: 'AfacadFlux_700Bold', color: '#102435' },
  group: { fontSize: 14, fontFamily: 'AfacadFlux_400Regular', color: '#405a68' },
  line: { fontSize: 13, lineHeight: 18, fontFamily: 'AfacadFlux_400Regular', color: '#193645' },
  chip: {
    position: 'absolute',
    right: 0,
    top: 22,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#cfd8dc',
  },
  chipText: { fontSize: 11, fontFamily: 'AfacadFlux_600SemiBold' },
  count: { fontSize: 13, fontFamily: 'AfacadFlux_400Regular', color: '#193645' },
  track: { height: 5, borderRadius: 3, backgroundColor: '#dde3e6', overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: '#6fcdb9' },
  actions: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  primary: { backgroundColor: '#3fc1d8', borderColor: '#3fc1d8' },
  muted: { backgroundColor: '#7ccfbf', borderColor: '#7ccfbf' },
  secondary: { backgroundColor: '#eefafd', borderColor: '#a7dbe6' },
  primaryText: { color: '#fff', fontSize: 15, fontFamily: 'AfacadFlux_700Bold' },
  secondaryText: { color: '#1c6f84', fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold' },
});
