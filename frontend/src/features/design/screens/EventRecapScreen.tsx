import { tr, uiLocale } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RecapBackdrop } from '../RecapGallery';
import { api } from '../../../lib/api';
import { isAdmin, isOrganizer } from '../roles';
import { RecapFeedback, type FeedbackNote } from '../RecapFeedback';
import { EventRecapMemories } from '../EventLists';
import { Frame } from '../components';
import Svg, { Circle, Path } from 'react-native-svg';
import { ToolbarIconButton } from '../ScreenHeader';
import { eventRecapReadings, weightText } from '../impactMeasurements';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';

// Figma 1356:3049 · Event Recap
export function EventRecapScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const { weighed, participants, area } = eventRecapReadings(data.recaps, event);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [overviewH, setOverviewH] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackNote[]>([]);
  useEffect(() => {
    if (!event?.id || !c.user) return setFeedback([]);
    let live = true;
    api
      .get<FeedbackNote[]>(`/api/events/${event.id}/feedback`)
      .then((r) => live && setFeedback(r.data ?? []))
      .catch(() => live && setFeedback([]));
    return () => {
      live = false;
    };
  }, [event?.id, c.user?.id]);
  const checked = data.checkins.some((r) => r.event_id === event?.id);
  // Certificates are for volunteers who took part; every role may leave feedback it is allowed to submit.
  const canCertificate = checked && !isOrganizer(c.user);
  const canFeedback = !!c.user && (checked || isAdmin(c.user) || event?.owner_id === c.user.id);
  const notes = data.recaps
    .filter((r) => r.event_id === event?.id && r.body)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const metrics = [
    [
      'Waste collected',
      weighed?.total_kg == null ? '—' : weightText(weighed.total_kg) + ' kg',
      require('../../../../assets/figma/mobile/7469e.svg'),
    ],
    [
      'Area restored',
      area == null ? '—' : weightText(area) + ' m²',
      require('../../../../assets/figma/mobile/61238.svg'),
    ],
    [
      'Participants',
      participants?.toLocaleString(uiLocale()) ?? '—',
      require('../../../../assets/figma/mobile/eee46.svg'),
    ],
    [
      'Planned hours',
      event?.duration_minutes ? weightText(event.duration_minutes / 60) : '—',
      require('../../../../assets/figma/mobile/3f7ad.svg'),
    ],
  ] as const;
  return (
    <Frame
      toolbar={{
        title: 'Event Recap',
        backId: '1356:3053',
        // The volunteer's certificate sits opposite Back: a modern award ribbon.
        trailing: canCertificate ? (
          <ToolbarIconButton testID="recap-certificate" label={tr('View certificate')} onPress={() => c.go('258:1450')}>
            <Svg width={24} height={24} viewBox="0 0 24 24" stroke="#244c61" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <Circle cx={12} cy={8.5} r={5.5} />
              <Path d="m8.8 13 -1.6 8.5 4.8-2.8 4.8 2.8 -1.6-8.5" />
            </Svg>
          </ToolbarIconButton>
        ) : undefined,
      }}
      id="1356:3049"
      width={393}
      height={852}
      background="#fff"
      immersive
      onScrollY={(y) => scrollY.setValue(y)}
    >
      <View>
      <RecapBackdrop />
      <FlowSection top={137}>
        {event ? (
          <>
            <Text accessibilityRole="header" style={s.title}>
              {event.title}
            </Text>
            <Text style={s.meta}>
              {[new Date(event.event_date).toLocaleString(uiLocale()), event.category]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <View style={s.overview} onLayout={(e) => setOverviewH(e.nativeEvent.layout.height)}>
              <Text accessibilityRole="header" style={s.heading}>
                {tr('Overview')}
              </Text>
              <View style={s.grid}>
                {metrics.map(([label, value, icon]) => (
                  <View style={s.card} key={label}>
                    <Image accessible={false} source={icon} contentFit="contain" style={s.icon} />
                    <Text style={s.meta}>{tr(label)}</Text>
                    <Text style={s.value}>{value}</Text>
                  </View>
                ))}
              </View>
            </View>
            {notes.length > 0 && (
              <View style={s.noteCard}>
                <Text accessibilityRole="header" style={s.heading}>
                  {tr('Event recap')}
                </Text>
                {notes.map((r) => (
                  <Text key={r.id} style={s.note}>
                    {r.body}
                  </Text>
                ))}
              </View>
            )}
            <EventRecapMemories scrollY={scrollY} />
            {(feedback.length > 0 || canFeedback) && (
              <View style={[s.noteCard, { height: overviewH ? overviewH * 2 : 560, marginTop: 29 }]}>
                <Text accessibilityRole="header" style={s.heading}>
                  {tr('Feedback')}
                </Text>
                <ScrollView
                  nestedScrollEnabled
                  style={{ flex: 1 }}
                  contentContainerStyle={{ gap: 10 }}
                  showsVerticalScrollIndicator={false}
                >
                  {feedback.length ? (
                    <RecapFeedback notes={feedback} />
                  ) : (
                    <Text style={s.note}>{tr('No feedback yet.')}</Text>
                  )}
                </ScrollView>
                {canFeedback && (
                  <Pressable accessibilityRole="button" onPress={() => c.go('258:1500')} style={[s.action, s.outlined]}>
                    <Text style={s.outlinedLabel}>{tr('Add feedback')}</Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        ) : loading ? (
          <Text style={styles.body}>{tr('Loading event…')}</Text>
        ) : (
          <SmallButton label={tr('Browse events')} onPress={() => c.go('258:426')} />
        )}
      </FlowSection>
      </View>
    </Frame>
  );
}
const s = StyleSheet.create({
  title: {
    fontSize: 26,
    lineHeight: 31,
    fontFamily: 'AfacadFlux_700Bold',
    color: '#202b31',
    textAlign: 'center',
  },
  meta: { fontSize: 15, fontFamily: 'AfacadFlux_400Regular', color: '#445e67', textAlign: 'center' },
  overview: {
    marginTop: 8,
    gap: 8,
    padding: 9,
    borderColor: '#c9d5de',
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: '#edfbff',
  },
  // Left, right and bottom padding equal the gap between the heading and the text.
  noteCard: {
    gap: 16,
    padding: 16,
    borderColor: '#c9d5de',
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: '#edfbff',
  },
  action: { minHeight: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  outlined: { backgroundColor: '#ffffff', borderColor: '#43c4d6' },
  outlinedLabel: { color: '#0a7f94', fontSize: 18, fontFamily: 'AfacadFlux_700Bold' },
  note: { fontSize: 16, lineHeight: 22, fontFamily: 'AfacadFlux_400Regular', color: '#213e51' },
  heading: { fontSize: 22, color: '#334b59', fontFamily: 'AfacadFlux_700Bold', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 110,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#70bbbf',
    backgroundColor: '#ccf1e5',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
    gap: 4,
    padding: 9,
  },
  icon: { width: 27, height: 27 },
  value: {
    fontSize: 22,
    lineHeight: 26,
    color: '#08758e',
    fontFamily: 'AfacadFlux_700Bold',
    textAlign: 'center',
  },
});
