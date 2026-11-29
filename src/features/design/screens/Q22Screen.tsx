import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Frame } from '../components';
import { FlowSection, SmallButton, useLiveData } from '../live';
import { currentMapLocation } from '../FilterPanels';
import OceanMap from '../OceanMap';
import { eventCoordinates, formatCoordinates, parseReportCoordinates } from '../reportLocation';
import { sharedTitle } from '../mapResults';
import { shareText } from '../share';

export function Q22Screen() {
  const { c, data } = useLiveData();
  const event =
    c.values.mapKind === 'event' ? data.events.find((e) => e.id === c.values.eventId) : undefined;
  const report = c.values.mapKind === 'report' ? data.reports.find(r => r.id === c.values.reportId) : undefined;
  const shared = c.values.mapKind === 'report' && !report ? data.sharedPins.find((r) => r.id === c.values.reportId) : undefined;
  const observation = data.observations.find(
    (o) => o.id === c.values.reportId && c.values.mapKind === 'observation',
  );
  const row =
    event ??
    report ??
    (observation
      ? { id: observation.id, title: observation.title, location: observation.subtitle }
      : undefined) ??
    (shared
      ? {
          id: shared.id,
          title: sharedTitle(shared),
          location: 'Approximate area · ' + formatCoordinates(shared),
        }
      : undefined);
  const coordinate = observation
    ? { latitude: observation.latitude, longitude: observation.longitude }
    : event
      ? eventCoordinates(event)
      : shared
        ? { latitude: shared.latitude, longitude: shared.longitude }
        : parseReportCoordinates(report?.location || '');
  const place = coordinate ? formatCoordinates(coordinate) : row?.location || '';
  const [reversed, setReversed] = useState(false);
  const mode = c.values.travelMode || 'driving';
  const location = c.values.mapOrigin;
  const start = reversed ? place : location,
    end = reversed ? location : place;
  const url =
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(end || '') +
    (start ? '&origin=' + encodeURIComponent(start) : '') +
    '&travelmode=' +
    encodeURIComponent(mode);
  return (
    <Frame id="403:3026" width={393} height={852} background="#fff">
      <FlowSection top={69}>
        <View style={s.row}>
          <SmallButton label="Back" onPress={c.back} />
          <Text style={s.title}>Directions</Text>
        </View>
        {row ? (
          <>
            <Text style={s.field}>{reversed ? row.location : 'Your current location'}</Text>
            <Text style={s.field}>{reversed ? 'Your current location' : row.location}</Text>
            <SmallButton
              label="Swap origin and destination"
              onPress={() =>
                c.run(async () => {
                  if (!reversed && !location) c.setValue('mapOrigin', await currentMapLocation());
                  setReversed((v) => !v);
                })
              }
            />
            <View style={s.row}>
              {[
                ['walking', 'Walking'],
                ['two-wheeler', 'Motorbike'],
                ['driving', 'Car'],
                ['bicycling', 'Cycling'],
              ].map(([key, name]) => (
                <SmallButton
                  key={key}
                  label={name}
                  selected={key === mode}
                  onPress={() => c.setValue('travelMode', key)}
                />
              ))}
            </View>
            {coordinate && (
              <View style={s.map}>
                <OceanMap
                  places={[{ id: row.id, title: row.title, coordinate }]}
                  onSelect={() => {}}
                  interactiveControls={false}
                />
              </View>
            )}
            <Text style={s.title}>{row.title}</Text>
            <Text style={s.text}>{row.location}</Text>
            {(shared || observation?.kind === 'wildlife') && <Text style={s.text}>This pin marks an approximate area.</Text>}
            <Text style={s.text}>Maps will calculate the route and travel time.</Text>
            <View style={s.row}>
              <SmallButton
                label="Start navigation"
                selected
                onPress={() => c.run(() => Linking.openURL(url))}
              />
              <SmallButton
                label="Share route"
                onPress={() =>
                  c.run(async () => {
                    await shareText(url);
                  })
                }
              />
            </View>
          </>
        ) : (
          <>
            <Text style={s.text}>Choose a mapped location to get directions.</Text>
            <SmallButton label="View activities" onPress={() => c.go('403:2866')} />
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  title: { fontSize: 22, fontFamily: 'AfacadFlux_700Bold', color: '#15313d' },
  text: { fontSize: 16, lineHeight: 22, fontFamily: 'AfacadFlux_400Regular', color: '#395664' },
  field: {
    borderColor: '#c8d7dc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    color: '#234451',
    fontSize: 16,
    fontFamily: 'AfacadFlux_400Regular',
  },
  map: {
    height: 245,
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#e6f5f8',
    marginVertical: 8,
  },
});
