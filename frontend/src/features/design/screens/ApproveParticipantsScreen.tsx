import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr, uiLocale } from '../../../i18n/messages';
import { moderateEventParticipant } from '../../../lib/services';
import { initials } from '../communityView';
import { Frame } from '../components';
import { EventCover } from '../EventCover';
import { FlowSection, useLiveData } from '../live';
import { useMemberAvatars } from '../useMemberAvatars';
import { result } from '../workflow';

const tabs = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
] as const;

// Figma 1356:347 · Approve Participants
export function ApproveParticipantsScreen() {
  const { c, data, loading } = useLiveData();
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('pending');
  const event = data.events.find((e) => e.id === c.values.eventId);
  const owner = !!event && !!c.user && event.owner_id === c.user.id;
  const people = data.registrations.filter((r) => r.event_id === event?.id && r.status === tab);
  const avatars = useMemberAvatars(people.map((p) => p.owner_id));
  const moderate = (id: string, status: 'approved' | 'rejected') =>
    c.run(async () => {
      result(await moderateEventParticipant(id, status));
      c.refresh('roster');
    }, true);
  return (
    <Frame
      toolbar={{ title: 'Approve Participants', backId: '1356:381' }}
      id="1356:347"
      width={393}
      height={852}
      background="#ffffff"
    >
      <FlowSection top={124}>
        {event ? (
          <>
            <EventCover path={event.cover_path} style={s.cover} />
            <Text accessibilityRole="header" style={s.title}>
              {event.title}
            </Text>
            <Text style={s.date}>
              {new Date(event.event_date).toLocaleString(uiLocale(), {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </Text>
            <View style={s.tabs}>
              {tabs.map(([key, label]) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: tab === key }}
                  onPress={() => setTab(key)}
                  style={[s.tab, tab === key && s.tabOn]}
                >
                  <Text style={[s.tabLabel, tab === key && s.tabLabelOn]}>{tr(label)}</Text>
                </Pressable>
              ))}
            </View>
            {people.map((p) => (
              <View key={p.id} style={s.row}>
                <View style={s.avatar}>
                  {avatars[p.owner_id] ? (
                    <Image cachePolicy="memory" source={{ uri: avatars[p.owner_id] }} contentFit="cover" style={s.photo} />
                  ) : (
                    <Text style={s.initial}>{initials(p.participant_name)}</Text>
                  )}
                </View>
                <View style={s.who}>
                  <Text numberOfLines={1} style={s.name}>
                    {p.participant_name}
                  </Text>
                  {!!p.volunteer_role && (
                    <Text numberOfLines={1} style={s.role}>
                      {tr(p.volunteer_role)}
                    </Text>
                  )}
                </View>
                {owner && (
                  <View style={s.actions}>
                    {p.status !== 'rejected' && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr('Reject')}
                        onPress={() => moderate(p.id, 'rejected')}
                        style={[s.circle, s.reject]}
                      >
                        <Svg width={20} height={20} viewBox="0 0 24 24" stroke="#d4381a" strokeWidth={2.4} fill="none" strokeLinecap="round">
                          <Path d="M7 7l10 10M17 7 7 17" />
                        </Svg>
                      </Pressable>
                    )}
                    {p.status !== 'approved' && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr('Approve')}
                        onPress={() => moderate(p.id, 'approved')}
                        style={[s.circle, s.approve]}
                      >
                        <Svg width={20} height={20} viewBox="0 0 24 24" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
                          <Path d="m5.5 12.5 4.2 4.2 8.8-9.2" />
                        </Svg>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            ))}
            {!people.length && <Text style={s.empty}>{tr('No participants to display.')}</Text>}
          </>
        ) : (
          <Text style={s.empty}>{loading ? tr('Loading participants…') : tr('Choose an event')}</Text>
        )}
      </FlowSection>
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 353 / 150, borderRadius: 12 },
  title: { fontFamily: bold, fontSize: 24, lineHeight: 30, color: '#202326', textAlign: 'center', marginTop: 4 },
  date: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, color: '#73787d', textAlign: 'center' },
  tabs: { flexDirection: 'row', gap: 8, marginVertical: 6 },
  tab: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: '#eceff1' },
  tabOn: { backgroundColor: '#43c4d6' },
  tabLabel: { fontFamily: bold, fontSize: 15, color: '#5b6870' },
  tabLabelOn: { color: '#fff' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d3dde2',
    backgroundColor: '#fff',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ddf4f9',
  },
  photo: { width: 40, height: 40 },
  initial: { fontFamily: bold, fontSize: 14, color: '#195c73' },
  who: { flex: 1, minWidth: 0 },
  name: { fontFamily: bold, fontSize: 17, color: '#202326' },
  role: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, color: '#73787d' },
  actions: { flexDirection: 'row', gap: 8 },
  circle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  reject: { backgroundColor: '#f5cbc8' },
  approve: { backgroundColor: '#43c4d6' },
  empty: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, color: '#526873', textAlign: 'center', marginTop: 10 },
});
