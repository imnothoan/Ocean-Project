import { Image } from 'expo-image';
import { campaignTitle } from '../donations';
import { tr, uiLocale } from '../../../i18n/messages';
import { BrandHeader, SearchRow } from '../ScreenHeader';
import { SceneActive } from '../PhoneTabScenes';
import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PhoneTabPage } from '../components';
import { EventCover } from '../EventCover';
import { eventFilterKeys, upcomingEvents } from '../eventFilters';
import { isOrganizer } from '../roles';
import { useLiveData } from '../live';
import type { OceanEvent } from '../../../lib/services';

export function EventsHomeScreen() {
  const live = useLiveData();
  const { c, data } = live;
  const v = c.values;
  // Filters and category chips only narrow Discovery; the search box narrows both lists.
  const active = eventFilterKeys.some((k) => v[k] && v[k] !== 'All');
  const focused = useContext(SceneActive);
  const searched = useMemo(
    () => upcomingEvents(data.events, { eventSearch: v.eventSearch }),
    [data.events, v.eventSearch, focused],
  );
  const events = useMemo(
    () => active ? upcomingEvents(data.events, v) : searched,
    [active, data.events, searched, v],
  );
  return <EventsContent live={live} active={active} events={events} searched={searched} />;
}

// Recheck dates on focus, but keep the existing list and image views if
// neither the data nor the order of upcoming events changed.
function sameEvents(a: OceanEvent[], b: OceanEvent[]) {
  return a === b || (a.length === b.length && a.every((event, index) => event === b[index]));
}

const EventsContent = memo(function EventsContent({ live: { c, data, loading }, active, events, searched }: {
  live: ReturnType<typeof useLiveData>; active: boolean; events: OceanEvent[]; searched: OceanEvent[];
}) {
  const v = c.values;
  const featured = useFeatured(searched, data.participantCounts);
  const locale = uiLocale();
  const dates = useMemo(() => ({
    date: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
  }), [locale]);
  function link(label: string, onPress: () => void) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={s.linkButton}>
        <Text style={s.link}>{label}</Text>
      </Pressable>
    );
  }
  function card(event: OceanEvent, isFeatured = false) {
    const date = new Date(event.event_date);
    return (
      <Pressable
        key={event.id}
        accessibilityRole="button"
        onPress={() => {
          c.setValue('eventId', event.id);
          c.go('258:735');
        }}
        style={[s.card, isFeatured ? s.featuredCard : s.discoverCard]}
      >
        {isFeatured && (
          <View style={s.row}>
            <Text style={s.eyebrow}>{tr("FEATURED EVENT")}</Text>
            {!!event.difficulty && <Text style={s.detail}>{tr(event.difficulty)}</Text>}
          </View>
        )}
        <EventCover path={event.cover_path} style={[s.photo, { height: isFeatured ? 110 : 72 }]} />
        <Text
          numberOfLines={isFeatured ? undefined : 2}
          style={isFeatured ? s.title : [s.name, s.nameFixed]}
        >
          {event.title}
        </Text>
        <Text style={s.detail}>
          {dates.date.format(date)} · {dates.time.format(date)}
        </Text>
        <Text numberOfLines={isFeatured ? undefined : 1} style={s.detail}>
          {event.location}
        </Text>
      </Pressable>
    );
  }
  return (
    <PhoneTabPage id="258:426" header={
      <BrandHeader>
        <SearchRow id="event-search" label={tr('Search events')} placeholder={tr('Event name or location…')}
          value={v.eventSearch} change={text => c.setValue('eventSearch', text)}
          filter={{ id: '258:484', label: tr('Event filters'), active, open: () => c.go('258:516') }} />
      </BrandHeader>
    }>
      <View style={s.shortcuts}>
        {([
          ['Calendar', '258:614'],
          ['My events', '258:906'],
          ...(isOrganizer(c.user) ? [['Organizer', '564:290'] as const] : []),
        ] as const).map(([label, route]) => (
          <Pressable
            key={route}
            testID={'event-shortcut-' + route}
            accessibilityRole="button"
            onPress={() => c.go(route)}
            style={({ pressed }) => [s.shortcut, pressed && s.shortcutPressed]}
          >
            <Text style={s.shortcutLabel}>{tr(label)}</Text>
          </Pressable>
        ))}
      </View>
      {featured.length ? (
        <FeaturedCarousel events={featured} render={(event) => card(event, true)} />
      ) : (
        <View style={s.empty}>
          <Image
            accessibilityLabel={tr("Coastal illustration")}
            source={require('../../../../assets/figma/mobile/7e54a.jpg')}
            contentFit="cover"
            style={[s.photo, { height: 100 }]}
          />
          <Text style={s.title}>
            {loading ? tr("Loading events…") : v.eventSearch ? tr("No matching events") : tr("No upcoming events")}
          </Text>
          {v.eventSearch
            ? link(tr("Clear filters"), () => {
                for (const key of [...eventFilterKeys, 'eventSearch']) c.setValue(key, '');
              })
            : isOrganizer(c.user) && link(tr("Organize an event"), () => c.go('258:1226'))}
        </View>
      )}
      <Text style={s.title}>{tr("Discover events")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
        {['All', 'Cleanup', 'Education', 'Rescues', 'Conservation'].map((category) => {
          const selected = (v.eventCategory || 'All') === category;
          return (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => c.setValue('eventCategory', category === 'All' ? '' : category)}
              style={[s.chip, selected && s.selected]}
            >
              <Text style={s.name}>{tr(category)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {events.length ? (
        <FlatList
          horizontal
          data={events}
          keyExtractor={item => item.id}
          renderItem={({ item }) => card(item)}
          contentContainerStyle={s.strip}
          showsHorizontalScrollIndicator={false}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          getItemLayout={(_, index) => ({ length: cardWidth, offset: (cardWidth + gap) * index, index })}
        />
      ) : (
        <View style={s.empty}>
          <Text style={s.name}>
            {loading ? tr("Loading events…") : tr("No matching events")}
          </Text>
          {active || v.eventSearch || v.eventCategory
            ? link(tr("Clear filters"), () => {
                for (const key of [...eventFilterKeys, 'eventSearch']) c.setValue(key, '');
              })
            : null}
        </View>
      )}
      <View style={s.row}>
        <Text style={s.title}>{tr("Pledge campaigns")}</Text>
        {link(tr("View all"), () => c.go('1581:1359'))}
      </View>
      {data.campaigns.slice(0, 2).map((campaign) => (
        <Pressable
          key={campaign.id}
          accessibilityLabel={campaignTitle(campaign)}
          accessibilityRole="button"
          style={s.campaign}
          onPress={() => {
            c.setValue('campaignId', campaign.id);
            c.setValue('campaign', campaign.name);
            c.go('1581:1458');
          }}
        >
          <Text style={s.name}>{campaignTitle(campaign)}</Text>
          <Text style={s.detail}>{campaign.organizer}</Text>
        </Pressable>
      ))}
      {!data.campaigns.length && (
        <Text style={s.detail}>{loading ? tr("Loading campaigns…") : tr("No campaigns published yet.")}</Text>
      )}
    </PhoneTabPage>
  );
}, (a, b) => a.live === b.live && a.active === b.active &&
  sameEvents(a.searched, b.searched) && sameEvents(a.events, b.events));
const slideMs = 3000;

// Most approved participants first; events with equal (or no) counts are ordered randomly once per mount.
function useFeatured(events: OceanEvent[], counts: Record<string, number>) {
  const luck = useRef(new Map<string, number>());
  return useMemo(() => {
    const roll = (id: string) => {
      if (!luck.current.has(id)) luck.current.set(id, Math.random());
      return luck.current.get(id)!;
    };
    return [...events]
      .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || roll(a.id) - roll(b.id))
      .slice(0, 3);
  }, [events, counts]);
}

// Paged horizontal strip that moves on every 3 seconds and returns to the first card after the last.
function FeaturedCarousel({
  events,
  render,
}: {
  events: OceanEvent[];
  render: (event: OceanEvent) => React.ReactNode;
}) {
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const current = useRef(0);
  const count = events.length;
  const focused = useContext(SceneActive);
  useEffect(() => {
    if (!focused || !width || count < 2) return;
    const timer = setInterval(() => {
      const next = (current.current + 1) % count;
      scroller.current?.scrollTo({ x: next * width, animated: next !== 0 || count < 3 });
      current.current = next;
      setPage(next);
    }, slideMs);
    return () => clearInterval(timer);
  }, [focused, width, count, page]);
  const settle = (x: number) => {
    const index = Math.max(0, Math.min(count - 1, Math.round(x / (width || 1))));
    current.current = index;
    setPage(index);
  };
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}
        onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.x)}
      >
        {events.map((event) => (
          <View key={event.id} style={{ width: width || '100%' }}>
            {render(event)}
          </View>
        ))}
      </ScrollView>
      {count > 1 && (
        <View style={s.dots} accessible={false}>
          {events.map((event, i) => (
            <View key={event.id} style={[s.dot, i === page && s.dotOn]} />
          ))}
        </View>
      )}
    </View>
  );
}
const cardWidth = 168;
const gap = 10;
const s = StyleSheet.create({
  strip: { flexDirection: 'row', gap, paddingRight: 4 },
  nameFixed: { height: 42 },
  featuredCard: { width: '100%' },
  discoverCard: { width: cardWidth, minHeight: 196 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#c4d6dd' },
  dotOn: { backgroundColor: '#087f96' },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  shortcut: {
    flexGrow: 1, flexBasis: 82, minHeight: 44, paddingHorizontal: 5, paddingVertical: 7,
    alignItems: 'center', justifyContent: 'center', borderRadius: 16,
    backgroundColor: '#e9f7fa', borderWidth: 1, borderColor: '#9abfc8',
  },
  shortcutPressed: { backgroundColor: '#bce5ec', borderColor: '#377b89' },
  shortcutLabel: { color: '#164e60', textAlign: 'center', fontSize: 16, lineHeight: 20, fontFamily: 'AfacadFlux_600SemiBold' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  link: { color: '#066d84', fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold' },
  linkButton: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
  card: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#cadbe2',
    backgroundColor: '#edfbff',
    borderRadius: 12,
    gap: 4,
  },
  half: { width: '48%', flexGrow: 1 },
  photo: { width: '100%', borderRadius: 9 },
  title: { fontSize: 20, lineHeight: 25, fontFamily: 'AfacadFlux_700Bold', color: '#102435' },
  name: { fontSize: 16, lineHeight: 21, fontFamily: 'AfacadFlux_600SemiBold', color: '#193645' },
  detail: { fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_400Regular', color: '#405a68' },
  eyebrow: { fontSize: 14, fontFamily: 'AfacadFlux_700Bold', color: '#405b66' },
  chip: {
    borderRadius: 19,
    backgroundColor: '#eef3f4',
    paddingHorizontal: 12,
    minHeight: 36,
    justifyContent: 'center',
  },
  selected: { backgroundColor: '#a0e3e8' },
  empty: { backgroundColor: '#edfaff', borderRadius: 12, padding: 12, gap: 6 },
  campaign: { borderWidth: 1, borderColor: '#c4d6dd', borderRadius: 12, padding: 12, gap: 3 },
});
