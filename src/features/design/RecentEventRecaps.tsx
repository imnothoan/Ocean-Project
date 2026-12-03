import { tr, uiLocale } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlowSection, useLiveData } from './live';
import type { EventRecap } from '../../lib/supabase';
import { weightText } from './impactMeasurements';

const icon = require('../../../assets/figma/mobile/5fd0e.png');

export function RecentEventRecaps() {
  const { c, data, loading } = useLiveData();
  // Event impact opens the newest recap for that event, including later measurements.
  const recent: EventRecap[] = [];
  for (const recap of data.recaps) {
    if (recap.event_id === recent[0]?.event_id) continue;
    recent.push(recap);
    if (recent.length === 2) break;
  }
  return (
    <FlowSection top={710} padding={22}>
      {!recent.length && (
        <Text style={s.body}>{loading ? tr('Loading activities…') : tr('No recaps yet.')}</Text>
      )}
      {recent.map((recap, index) => {
        const event = data.events.find((row) => row.id === recap.event_id);
        const title = event?.title || 'Event recap';
        return (
          <Pressable
            key={recap.id}
            testID={index === 0 ? '311:4423' : '311:4457'}
            accessibilityRole="button"
            accessibilityLabel={tr('Open recap for {title}', { title })}
            onPress={() => {
              c.setValue('eventId', recap.event_id);
              c.go('311:1159');
            }}
            style={s.card}
          >
            <View style={s.icon}>
              <Image source={icon} contentFit="contain" style={s.glyph} />
            </View>
            <View style={s.copy}>
              <View style={s.heading}>
                <Text style={s.title}>{title}</Text>
                <Text style={s.body}>{new Date(recap.created_at).toLocaleDateString(uiLocale())}</Text>
              </View>
              {!!event?.location && <Text style={s.body}>{event.location}</Text>}
              {recap.total_kg != null && (
                <Text style={s.body}>
                  {tr('{value} kg recorded', { value: weightText(Number(recap.total_kg)) })}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </FlowSection>
  );
}
const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#c9d5de',
    backgroundColor: '#edfbff',
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#a5e0f2',
  },
  glyph: { width: 32, height: 32 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  heading: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, rowGap: 2 },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 16,
    lineHeight: 20,
    color: '#3f596b',
  },
  body: {
    flexShrink: 1,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 15,
    lineHeight: 19,
    color: '#3f596b',
  },
});
