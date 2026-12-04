import { tr, uiLocale } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { EventRecapMemories } from '../EventLists';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { eventRecapReadings, weightText } from '../impactMeasurements';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';

// Figma 1356:3049 · Event Recap
export function EventRecapScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const { weighed, participants, area } = eventRecapReadings(data.recaps, event);
  const metrics = [
    [
      'Waste collected',
      weighed?.total_kg == null ? '—' : weightText(weighed.total_kg) + ' kg',
      require('../../../../assets/figma/mobile/7469e.svg'),
    ],
    [
      'Recyclable waste',
      weighed?.recyclable_kg == null ? '—' : weightText(weighed.recyclable_kg) + ' kg',
      require('../../../../assets/figma/mobile/3f90f.svg'),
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
    <Frame id="1356:3049" width={393} height={852} background="#fff">
      <Surface node="1356:3052" box={[131, 69, 131, 43]} fill="#a5e0f2" radius={20} />
      <Artwork
        node="1356:3053"
        box={[25, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/5110e.svg')}
      />
      <Copy
        node="1356:3056"
        box={[131, 76, 131, 29]}
        text="Event Recap"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Link node="1356:3053" box={[25, 69, 43, 43]} to="back" label="Back" />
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
            <View style={s.overview}>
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
              {area != null && (
                <Text style={s.meta}>
                  {tr('Area restored · {value} m²', { value: weightText(area) })}
                </Text>
              )}
            </View>
            <EventRecapMemories />
          </>
        ) : loading ? (
          <Text style={styles.body}>{tr('Loading event…')}</Text>
        ) : (
          <SmallButton label={tr('Browse events')} onPress={() => c.go('258:426')} />
        )}
      </FlowSection>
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
