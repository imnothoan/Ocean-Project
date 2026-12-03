import { tr, uiLocale } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, SmallButton, useLiveData } from '../live';
import { RecapPhotos } from '../Impact';
import { SlidingSheet } from '../SlidingSheet';
import { eventRecapReadings, weightText } from '../impactMeasurements';

const filters = ['All events', 'With a recap', 'Awaiting a recap'] as const;
const icons = {
  event: require('../../../../assets/figma/mobile/4899e.svg'),
  status: require('../../../../assets/figma/mobile/9d1ca.svg'),
  chevron: require('../../../../assets/figma/mobile/4abfc.svg'),
  waste: require('../../../../assets/figma/mobile/940df.svg'),
  recycled: require('../../../../assets/figma/mobile/5d788.svg'),
  area: require('../../../../assets/figma/mobile/61238.svg'),
  volunteers: require('../../../../assets/figma/mobile/6534c.svg'),
  carbon: require('../../../../assets/figma/mobile/093d0.svg'),
};
type Filter = (typeof filters)[number];

// Figma 311:1159 · Frame 9 - Campaign Impact Stats
export function Frame9CampaignImpactStatsScreen() {
  const { c, data, loading } = useLiveData();
  const [picker, setPicker] = useState<'event' | 'status'>();
  const [filter, setFilter] = useState<Filter>('All events');
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 360;
  const recorded = new Set(data.recaps.map((r) => r.event_id));
  const events = data.events.filter(
    (e) => filter === 'All events' || recorded.has(e.id) === (filter === 'With a recap'),
  );
  const event =
    events.find((e) => e.id === c.values.eventId) ??
    events.find((e) => e.id === data.recaps[0]?.event_id) ??
    events[0];
  const { latest: recap, weighed, participants, area } = eventRecapReadings(data.recaps, event);
  const metrics = [
    [
      icons.waste,
      'Waste collected',
      weighed?.total_kg != null ? weightText(weighed.total_kg) + ' kg' : '—',
    ],
    [
      icons.recycled,
      'Recycled',
      weighed?.recyclable_kg != null ? weightText(weighed.recyclable_kg) + ' kg' : '—',
    ],
    [icons.volunteers, 'Participants counted', participants?.toLocaleString(uiLocale()) ?? '—'],
    [icons.area, 'Area restored', area == null ? '—' : weightText(area) + ' m²'],
    [icons.carbon, 'Estimated CO₂ saved', '—'],
  ] as const;
  return (
    <Frame id="311:1159" width={393} height={852} background="#fff">
      <Surface node="311:1255" box={[107, 69, 180, 43]} fill="#a5e0f2" radius={20} />
      <Artwork
        node="311:1256"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/9e88c.svg')}
      />
      <Copy
        node="311:1259"
        box={[116, 77, 162, 26]}
        text="Campaign Impact"
        typeStyle={{
          fontFamily: 'AfacadFlux_600SemiBold',
          fontSize: 20,
          lineHeight: 25.4,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Link node="311:1256" box={[23, 69, 43, 43]} to="back" label="Back" />
      <FlowSection top={132}>
        <View style={[s.controls, stacked && s.vertical]}>
          {(
            [
              ['event', '311:1166', icons.event, 'Choose event', event?.title || tr('Choose event')],
              ['status', '311:1162', icons.status, 'Filter recap status', tr(filter)],
            ] as const
          ).map(([key, node, icon, label, value]) => (
            <Pressable
              key={key}
              testID={node}
              accessibilityRole="button"
              accessibilityLabel={tr(label) + ', ' + value}
              onPress={() => setPicker(key)}
              style={[s.picker, stacked && s.full]}
            >
              <Image source={icon} accessible={false} style={s.icon} />
              <Text style={[s.body, s.grow]}>{value}</Text>
              <Image source={icons.chevron} accessible={false} contentFit="contain" style={s.chevron} />
            </Pressable>
          ))}
        </View>
        {event ? (
          <>
            <Text accessibilityRole="header" style={s.heading}>
              {event.title}
            </Text>
            <Text style={s.body}>
              {[event.location, new Date(event.event_date).toLocaleDateString(uiLocale())]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <View style={s.photos}>
              <RecapPhotos cover={event.cover_path} recap={recap?.photo_path} />
            </View>
            <Text style={s.heading}>{tr('Event recap')}</Text>
            <Text style={s.body}>
              {recap?.body || tr('The organizer has not published a recap yet.')}
            </Text>
            <Text style={s.heading}>{tr('Event impact')}</Text>
            {weighed && (
              <Text style={s.body}>
                {tr('Weight recorded on {value}.', {
                  value: new Date(weighed.created_at).toLocaleDateString(uiLocale()),
                })}
              </Text>
            )}
            <View style={s.grid}>
              {metrics.map(([icon, label, value]) => (
                <View key={label} style={[s.metric, (stacked || icon === icons.carbon) && s.wide]}>
                  <Image source={icon} accessible={false} contentFit="contain" style={s.metricIcon} />
                  <View style={s.grow}>
                    <Text style={s.number}>{value}</Text>
                    <Text style={s.body}>{tr(label)}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={s.body}>{tr('A dash marks a measurement that has not been reported.')}</Text>
            <SmallButton
              label={tr('Event details')}
              onPress={() => {
                c.setValue('eventId', event.id);
                c.go('258:735');
              }}
            />
          </>
        ) : (
          <>
            <Text style={s.body}>
              {loading
                ? tr('Loading events…')
                : filter === 'All events'
                  ? tr('No public events yet.')
                  : tr('No events match this status.')}
            </Text>
            {filter !== 'All events' && (
              <SmallButton label={tr('Show all events')} onPress={() => setFilter('All events')} />
            )}
            <SmallButton label={tr('Browse events')} onPress={() => c.go('258:426')} />
          </>
        )}
        {picker && (
          <SlidingSheet
            id="campaign-impact-picker"
            title={picker === 'event' ? tr('Choose event') : tr('Recap status')}
            edge="bottom"
            onClose={() => setPicker(undefined)}
          >
            {(dismiss) =>
              picker === 'event' ? (
                events.length ? (
                  events.map((e) => (
                    <SmallButton
                      key={e.id}
                      label={e.title}
                      selected={event?.id === e.id}
                      onPress={() => dismiss(() => c.setValue('eventId', e.id))}
                    />
                  ))
                ) : (
                  <Text style={s.body}>{tr('No events match this status.')}</Text>
                )
              ) : (
                filters.map((value) => (
                  <SmallButton
                    key={value}
                    label={value}
                    selected={filter === value}
                    onPress={() => dismiss(() => setFilter(value))}
                  />
                ))
              )
            }
          </SlidingSheet>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  controls: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  vertical: { flexDirection: 'column' },
  full: { flex: 0 },
  grow: { flex: 1, minWidth: 0 },
  picker: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  icon: { width: 20, height: 20 },
  chevron: { width: 11, height: 7 },
  heading: { fontFamily: 'AfacadFlux_700Bold', color: '#2b2b2b', fontSize: 20, marginTop: 6 },
  body: { fontFamily: 'AfacadFlux_400Regular', color: '#3f596b', fontSize: 15, lineHeight: 20 },
  photos: {
    height: 187,
    marginVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#edfbff',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: {
    flexBasis: '46%',
    flexGrow: 1,
    minHeight: 71,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 10,
    backgroundColor: '#edfbff',
    gap: 8,
  },
  wide: { flexBasis: '100%' },
  metricIcon: { width: 26, height: 28 },
  number: { fontFamily: 'AfacadFlux_600SemiBold', color: '#091727', fontSize: 18 },
});
