import { campaignTitle } from '../donations';
import { tr, uiLocale } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { useRef, type ComponentRef } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PhoneTabPage } from '../components';
import { eventPhotoUrl } from '../eventPhotos';
import { eventFilterKeys, upcomingEvents } from '../eventFilters';
import { useLiveData } from '../live';
import type { OceanEvent } from '../../../lib/services';

export function EventsHomeScreen() {
  const { c, data, loading } = useLiveData();
  const v = c.values;
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const events = upcomingEvents(data.events, v);
  const active = eventFilterKeys.some((k) => v[k] && v[k] !== 'All');
  function link(label: string, onPress: () => void) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={s.linkButton}>
        <Text style={s.link}>{label}</Text>
      </Pressable>
    );
  }
  function card(event: OceanEvent, featured = false) {
    const cover = eventPhotoUrl(event.cover_path);
    return (
      <Pressable
        key={event.id}
        accessibilityRole="button"
        onPress={() => {
          c.setValue('eventId', event.id);
          c.go('258:735');
        }}
        style={[s.card, !featured && s.half]}
      >
        {featured && (
          <View style={s.row}>
            <Text style={s.eyebrow}>{tr("FEATURED EVENT")}</Text>
            {!!event.difficulty && <Text style={s.detail}>{tr(event.difficulty)}</Text>}
          </View>
        )}
        {!!cover && (
          <Image
            source={{ uri: cover }}
            contentFit="cover"
            style={[s.photo, { height: featured ? 110 : 72 }]}
          />
        )}
        <Text style={featured ? s.title : s.name}>{event.title}</Text>
        <Text style={s.detail}>
          {new Date(event.event_date).toLocaleDateString(uiLocale(), { month: 'short', day: 'numeric' })} ·{' '}
          {new Date(event.event_date).toLocaleTimeString(uiLocale(), {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
        <Text style={s.detail}>{event.location}</Text>
      </Pressable>
    );
  }
  return (
    <PhoneTabPage id="258:426">
      <View style={s.row}>
        <View style={s.search}>
          <TextInput
            ref={ref}
            testID="event-search"
            accessibilityLabel={tr("Search events")}
            placeholder={tr("Event name or location…")}
            placeholderTextColor="#556b78"
            value={v.eventSearch || ''}
            onChangeText={(t) => c.setValue('eventSearch', t)}
            onSubmitEditing={Keyboard.dismiss}
            returnKeyType="search"
            style={[s.detail, { flex: 1 }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={v.eventSearch ? tr("Clear search") : tr("Search events")}
            onPress={() => (v.eventSearch ? c.setValue('eventSearch', '') : ref.current?.focus())}
            style={s.icon}
          >
            {v.eventSearch ? (
              <Text style={s.title}>{tr("×")}</Text>
            ) : (
              <Image source={require('../../../../assets/figma/mobile/ffcea.svg')} style={s.iconArt} />
            )}
          </Pressable>
        </View>
        <Pressable
          testID="258:484"
          accessibilityRole="button"
          accessibilityLabel={tr("Event filters")}
          accessibilityState={{ selected: active }}
          onPress={() => {
            Keyboard.dismiss();
            c.go('258:516');
          }}
          style={[s.icon, s.outline, active && s.selected]}
        >
          <Image source={require('../../../../assets/figma/mobile/0bc17.svg')} style={s.iconArt} />
        </Pressable>
      </View>
      <View style={s.shortcuts}>
        {([
          ['Calendar', '258:614'],
          ['My events', '258:906'],
          ['Organizer', '564:290'],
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
      {events[0] ? (
        card(events[0], true)
      ) : (
        <View style={s.empty}>
          <Image
            accessibilityLabel={tr("Coastal illustration")}
            source={require('../../../../assets/figma/mobile/7e54a.jpg')}
            contentFit="cover"
            style={[s.photo, { height: 100 }]}
          />
          <Text style={s.title}>
            {loading ? tr("Loading events…") : active || v.eventSearch ? tr("No matching events") : tr("No upcoming events")}
          </Text>
          {active || v.eventSearch
            ? link(tr("Clear filters"), () => {
                for (const key of [...eventFilterKeys, 'eventSearch']) c.setValue(key, '');
              })
            : link(tr("Organize an event"), () => c.go('258:1226'))}
        </View>
      )}
      <View style={s.row}>
        <Text style={s.title}>{tr("Discover events")}</Text>
        {events.length > 3 &&
          link(v.eventShowAll ? tr("Show less") : tr("View all"), () =>
            c.setValue('eventShowAll', v.eventShowAll ? '' : 'yes'),
          )}
      </View>
      <View style={s.wrap}>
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
      </View>
      {events.length > 1 && (
        <View style={s.wrap}>{events.slice(1, v.eventShowAll ? undefined : 3).map((e) => card(e))}</View>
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
}
const s = StyleSheet.create({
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
  search: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#c6d6df',
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
  },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconArt: { width: 21, height: 21 },
  outline: { borderWidth: 1, borderColor: '#c6d6df', borderRadius: 22 },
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
