import { campaignTitle } from '../donations';
import { tr, uiLocale } from '../../../i18n/messages';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../../lib/supabase';
import { Frame } from '../components';
import { eventPhotoUrl } from '../eventPhotos';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { shareText } from '../share';

// Figma 258:735 · Event Detail
export function EventDetailScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const owner = event?.owner_id;
  const campaign = data.campaigns.find(row => row.id === event?.pledge_campaign_id);
  const [organizer, setOrganizer] = useState<{ id: string; name: string }>();
  useEffect(() => {
    if (!owner || owner === c.user?.id) return;
    let active = true;
    supabase
      .from('ocean_profiles')
      .select('display_name')
      .eq('id', owner)
      .maybeSingle()
      .then(({ data: p }) => {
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
  const cover = eventPhotoUrl(event?.cover_path);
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
    <Frame id="258:735" width={393} height={941} background="#fff">
      <FlowSection top={68}>
        <View style={s.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Back')}
            style={s.circle}
            onPress={c.back}
          >
            <Image source={require('../../../../assets/figma/mobile/ca774.svg')} style={s.icon} />
          </Pressable>
          <Text style={s.heading} accessibilityRole="header">
            {tr('Event detail')}
          </Text>
          {event ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Share event')}
              style={s.circle}
              onPress={() =>
                c.run(async () => {
                  await shareText([event.title, when, event.location].filter(Boolean).join(' · '));
                })
              }
            >
              <Image
                source={require('../../../../assets/figma/mobile/57e4f.svg')}
                style={{ width: 24, height: 24 }}
              />
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>
        {event ? (
          <>
            {cover && (
              <Image
                source={{ uri: cover }}
                accessibilityLabel={event.title}
                contentFit="cover"
                style={s.cover}
              />
            )}
            <Text style={s.title}>{event.title}</Text>
            <Text style={s.body}>{[event.category, event.difficulty].filter(Boolean).join(' · ')}</Text>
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
            <Pressable
              testID="258:751"
              accessibilityRole="button"
              style={s.primary}
              onPress={c.binding.actions['258:751']}
            >
              <Text style={s.primaryText}>{c.binding.labels['258:752']}</Text>
            </Pressable>
            <SmallButton label={tr('Event checklist')} onPress={() => c.go('258:842')} />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  heading: {
    ...styles.title,
    fontSize: 20,
    lineHeight: 26,
    paddingVertical: 8,
    paddingHorizontal: 24,
    backgroundColor: '#a5e0f2',
    borderRadius: 24,
    overflow: 'hidden',
    flexShrink: 1,
  },
  circle: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#a5e0f2',
  },
  icon: { width: 43, height: 43 },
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
    marginVertical: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
    borderRadius: 16,
  },
  primaryText: { ...styles.title, color: '#083842', textAlign: 'center' },
});
