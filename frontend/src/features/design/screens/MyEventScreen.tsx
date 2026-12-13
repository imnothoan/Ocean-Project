import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr, uiLocale } from '../../../i18n/messages';
import { api } from '../../../lib/api';
import type { OceanEvent } from '../../../lib/services';
import { Frame } from '../components';
import { EventCover } from '../EventCover';
import { FlowSection, useLiveData } from '../live';
import { result } from '../workflow';

const badges: Record<string, { label: string; bg: string; color: string }> = {
  approved: { label: 'Registered', bg: '#9ad9c5', color: '#1d6b57' },
  pending: { label: 'Pending', bg: '#fde3a8', color: '#7a5a0a' },
  rejected: { label: 'Rejected', bg: '#f5cbc8', color: '#a8321a' },
  ended: { label: 'Ended', bg: '#ff8a6b', color: '#fff' },
};

// Tick counts of each private packing checklist, used for the progress bar.
function useChecklistTicks(ids: string[], user?: string) {
  const [ticks, setTicks] = useState<Record<string, number>>({});
  const key = ids.join(',');
  useEffect(() => {
    if (!user || !key) return;
    let live = true;
    Promise.all(
      key.split(',').map(async (id) => {
        try {
          return [id, (result(await api.get<string[]>(`/api/events/${id}/packing`)) ?? []).length] as const;
        } catch {
          return [id, 0] as const;
        }
      }),
    ).then((rows) => live && setTicks(Object.fromEntries(rows)));
    return () => {
      live = false;
    };
  }, [key, user]);
  return ticks;
}

const when = (event: OceanEvent) =>
  new Date(event.event_date).toLocaleDateString(uiLocale(), { weekday: 'short', month: 'short', day: 'numeric' }) +
  ' · ' +
  new Date(event.event_date).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' }) +
  (event.location ? ' · ' + event.location : '');

// Figma 258:906 · My Event
export function MyEventScreen() {
  const { c, data, loading } = useLiveData();
  const mine = data.registrations.filter((r) => r.owner_id === c.user?.id);
  const now = Date.now();
  const registered = data.events.flatMap((event) => {
    const reg = mine.find((r) => r.event_id === event.id);
    return reg ? [{ event, status: reg.status }] : [];
  });
  const isPast = (e: OceanEvent) => !!e.ended_at || Date.parse(e.event_date) < now;
  const next = registered.filter((r) => !isPast(r.event));
  const past = registered
    .filter((r) => isPast(r.event))
    .sort((a, b) => Date.parse(b.event.event_date) - Date.parse(a.event.event_date));
  const explore = useMemo(
    () =>
      data.events
        .filter((e) => !isPast(e) && !mine.some((r) => r.event_id === e.id) && e.owner_id !== c.user?.id)
        .sort((a, b) => Date.parse(a.event_date) - Date.parse(b.event_date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.events, data.registrations, c.user?.id],
  );
  const ticks = useChecklistTicks(next.map((r) => r.event.id), c.user?.id);
  // Prototype flow: a registered event opens its checklist; other events open their details.
  const open = (event: OceanEvent, to = '258:735') => {
    c.setValue('eventId', event.id);
    c.go(to);
  };
  const card = ({ event, status }: { event: OceanEvent; status: string }, ended: boolean) => {
    const badge = badges[ended ? 'ended' : status] ?? badges.pending;
    const total = event.preparation?.length ?? 0;
    const done = Math.min(ticks[event.id] ?? 0, total);
    return (
      <Pressable
        key={event.id}
        accessibilityRole="button"
        accessibilityLabel={event.title}
        onPress={() => open(event, ended ? '1356:3049' : '258:842')}
        style={s.card}
      >
        <EventCover path={event.cover_path} style={s.cover} />
        <View style={s.line}>
          <Text numberOfLines={2} style={s.title}>
            {event.title}
          </Text>
          <View style={[s.badge, { backgroundColor: badge.bg }]}>
            <Text style={[s.badgeText, { color: badge.color }]}>{tr(badge.label)}</Text>
          </View>
        </View>
        <Text numberOfLines={1} style={s.detail}>
          {when(event)}
        </Text>
        {!ended && total > 0 && (
          <View style={s.progress}>
            <Text style={s.detail}>{tr('Checklist {done}/{total}', { done, total })}</Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${(done / total) * 100}%` }]} />
            </View>
          </View>
        )}
      </Pressable>
    );
  };
  return (
    <Frame
      toolbar={{
        title: 'My Event',
        backId: '258:913',
        trailing: (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Calendar')}
            onPress={() => c.go('258:614')}
            style={s.calendar}
          >
            <Svg
              width={26}
              height={26}
              viewBox="0 0 24 24"
              stroke="#21475c"
              fill="none"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M8 3v3m8-3v3M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM4 9.5h16M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17h.01M12 17h.01" />
            </Svg>
          </Pressable>
        ),
      }}
      id="258:906"
      width={393}
      height={852}
      background="#ffffff"
    >
      <FlowSection top={124}>
        <Text style={s.heading}>{tr('Your next events')}</Text>
        {next.map((r) => card(r, false))}
        {!next.length && (
          <Text style={s.detail}>{loading ? tr('Loading events…') : tr('No events here yet.')}</Text>
        )}
        <Text style={s.heading}>{tr('Explore more')}</Text>
        {explore.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
            {explore.map((event) => (
              <Pressable
                key={event.id}
                accessibilityRole="button"
                accessibilityLabel={event.title}
                onPress={() => open(event)}
                style={s.mini}
              >
                <EventCover path={event.cover_path} style={s.miniPhoto} />
                <Text numberOfLines={2} style={s.miniName}>
                  {event.title}
                </Text>
                <Text style={s.detail}>
                  {new Date(event.event_date).toLocaleDateString(uiLocale(), { month: 'short', day: 'numeric' })} ·{' '}
                  {new Date(event.event_date).toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text numberOfLines={1} style={s.detail}>
                  {event.location}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={s.detail}>{loading ? tr('Loading events…') : tr('No other events to explore.')}</Text>
        )}
        <Text style={s.heading}>{tr('Past activities')}</Text>
        {past.map((r) => card(r, true))}
        {!past.length && <Text style={s.detail}>{tr('No events here yet.')}</Text>}
      </FlowSection>
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  heading: { fontFamily: bold, fontSize: 20, lineHeight: 25, color: '#102435', marginTop: 6 },
  calendar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#a5e0f2' },
  card: { padding: 12, gap: 5, borderRadius: 12, borderWidth: 1, borderColor: '#cadbe2', backgroundColor: '#edfbff' },
  cover: { width: '100%', aspectRatio: 311 / 114, borderRadius: 9 },
  line: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  title: { flex: 1, fontFamily: bold, fontSize: 19, lineHeight: 24, color: '#102435' },
  badge: { paddingHorizontal: 10, minHeight: 24, justifyContent: 'center', borderRadius: 12, marginTop: 2 },
  badgeText: { fontFamily: bold, fontSize: 12 },
  detail: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20, color: '#405a68' },
  progress: { gap: 5, marginTop: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: '#d5dde1', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#7fd3bd' },
  strip: { flexDirection: 'row', gap: 10, paddingRight: 4 },
  // Same fixed size as the cards in Discover events.
  mini: {
    width: 168,
    height: 196,
    padding: 12,
    gap: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cadbe2',
    backgroundColor: '#edfbff',
  },
  miniPhoto: { width: '100%', height: 72, borderRadius: 9 },
  miniName: { height: 42, fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, lineHeight: 21, color: '#193645' },
});
