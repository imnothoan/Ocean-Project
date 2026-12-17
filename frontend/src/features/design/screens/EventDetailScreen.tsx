import { campaignTitle } from '../donations';
import { tr, uiLocale } from '../../../i18n/messages';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../../../lib/api';
import { Frame } from '../components';
import { EventCover } from '../EventCover';
import { eventPhase } from '../eventPhase';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import Svg, { Path } from 'react-native-svg';
import { f, ProgressCard, useFundraiser } from '../FundraiserKit';

// Figma 258:735 · Event Detail
export function EventDetailScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const owner = event?.owner_id;
  const registered = data.registrations.some((r) => r.event_id === event?.id && r.owner_id === c.user?.id);
  const campaign = data.campaigns.find((row) => row.id === event?.pledge_campaign_id);
  const { data: fund } = useFundraiser(event?.id);
  const mineToRun = !!event && !!c.user && event.owner_id === c.user.id;
  const [organizer, setOrganizer] = useState<{ id: string; name: string }>();
  useEffect(() => {
    if (!owner || owner === c.user?.id) return;
    let active = true;
    api.get<{ display_name: string }[]>(`/api/profiles?ids=${owner}`).then(({ data: rows }) => {
      const p = rows?.[0];
      if (active && p?.display_name) setOrganizer({ id: owner, name: p.display_name });
    });
    return () => {
      active = false;
    };
  }, [owner, c.user?.id]);
  const name =
    owner === c.user?.id
      ? data.profile.display_name || 'You'
      : organizer?.id === owner
        ? organizer?.name
        : undefined;
  const when = event
    ? new Date(event.event_date).toLocaleString(uiLocale(), {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';
  const goThere = () => {
    c.setValue('mapKind', 'event');
    c.go('403:3026');
  };
  return (
    <Frame
      toolbar={{
        title: tr('Event detail'),
        trailing: event && eventPhase(event) !== 'ended' && (event.owner_id === c.user?.id || registered) ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Event checklist')}
            style={s.circle}
            onPress={() => c.go('258:842')}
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
              <Path d="M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1ZM8 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1M8.8 14.2l2.1 2.1 4.3-4.6" />
            </Svg>
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        ),
      }}
      id="258:735"
      width={393}
      height={941}
      background="#fff"
      bottomControls={
        event ? (
          <View style={s.footer}>
            <Pressable
              testID="258:751"
              accessibilityRole="button"
              style={s.primary}
              onPress={c.binding.actions['258:751']}
            >
              <Text style={s.primaryText}>{c.binding.labels['258:752']}</Text>
            </Pressable>
          </View>
        ) : undefined
      }
    >
      <FlowSection top={128}>
        {event ? (
          <>
            <EventCover path={event.cover_path} style={s.cover} />
            <Text style={s.title}>{event.title}</Text>
            <Text style={s.body}>
              {[event.category, event.difficulty]
                .filter((label): label is string => !!label)
                .map((label) => tr(label))
                .join(' · ')}
            </Text>
            <View style={styles.row}>
              <View style={s.inline}>
                <Image source={require('../../../../assets/figma/mobile/3cc1d.svg')} style={s.small} />
                <Text style={[s.value, s.flex]}>{when}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Directions to the event')}
                onPress={goThere}
                style={s.inline}
              >
                <Image source={require('../../../../assets/figma/mobile/dfcf6.svg')} style={s.small} />
                <View style={s.flex}>
                  <Text style={s.body}>{event.location}</Text>
                  <Text style={s.link}>{tr('Get directions')}</Text>
                </View>
              </Pressable>
            </View>
            {!!event.description && (
              <>
                <Text style={s.value}>{tr('About this event')}</Text>
                <Text style={s.body}>{event.description}</Text>
              </>
            )}
            {fund?.fundraiser && (
              <ProgressCard progress={fund.progress} goal={fund.fundraiser.goal_vnd}>
                <View style={s.fundActions}>
                  <Pressable accessibilityRole="button" onPress={() => c.go('event-donate')} style={s.donate}>
                    <Text style={s.donateText}>{tr('Donate')}</Text>
                  </Pressable>
                  {mineToRun && (
                    <Pressable accessibilityRole="button" onPress={() => c.go('event-donations')} hitSlop={8}>
                      <Text style={f.link}>{tr('Manage donations')} ›</Text>
                    </Pressable>
                  )}
                </View>
              </ProgressCard>
            )}
            {campaign && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('View pledge campaign {name}', { name: campaignTitle(campaign) })}
                style={styles.row}
                onPress={() => {
                  c.setValue('campaignId', campaign.id);
                  c.setValue('campaign', campaign.name);
                  c.go('1581:1458');
                }}
              >
                <Text style={s.body}>{tr('Pledge campaign')}</Text>
                <Text style={s.link}>{campaignTitle(campaign)} ›</Text>
              </Pressable>
            )}
            {!!name && (
              <>
                <Text style={s.value}>{tr('Organized by')}</Text>
                <Text style={s.body}>{name}</Text>
              </>
            )}
            <Text style={s.value}>
              {event.capacity
                ? tr('{capacity} places', { capacity: event.capacity })
                : tr('Open attendance')}
            </Text>
          </>
        ) : (
          <>
            <Text style={s.title}>{loading ? tr('Loading event…') : tr('Choose an event')}</Text>
            <SmallButton label={tr('Browse events')} onPress={() => c.go('258:426')} />
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  circle: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#a5e0f2',
  },
  small: { width: 18, height: 18 },
  cover: { alignSelf: 'stretch', aspectRatio: 353 / 186, borderRadius: 10 },
  title: { ...styles.heading, fontSize: 24, lineHeight: 30 },
  body: { ...styles.body, fontSize: 16, lineHeight: 22 },
  value: { ...styles.title, marginTop: 5 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 44 },
  flex: { flex: 1 },
  link: { ...styles.body, color: '#07677d', fontFamily: 'AfacadFlux_600SemiBold' },
  primary: {
    minHeight: 49,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
    borderRadius: 16,
  },
  primaryText: { ...styles.title, color: '#fff', textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 8, backgroundColor: '#fff' },
  fundActions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  donate: { minHeight: 42, paddingHorizontal: 22, justifyContent: 'center', borderRadius: 21, backgroundColor: '#43c4d6' },
  donateText: { ...styles.title, color: '#fff' },
});
