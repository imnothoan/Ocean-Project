import { useState } from 'react';
import * as Location from 'expo-location';
import { Keyboard, Platform, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Frame } from './components';
import { FlowSection, SmallButton, styles, useLiveData } from './live';
import { currentMapLocation } from './FilterPanels';
import ReportLocationMap from './ReportLocationMap';
import { formatCoordinates, parseReportCoordinates } from './reportLocation';

export function ReportLocationStep({ animal = false }: { animal?: boolean }) {
  const { c } = useLiveData();
  const v = c.values,
    location = v.reportLocation || '';
  const [query, setQuery] = useState(location);
  const point = parseReportCoordinates(location);
  function choose(value: string) {
    c.setValue('reportLocation', value);
    setQuery(value);
  }
  function locate() {
    c.run(async () => choose(await currentMapLocation()));
  }
  function search() {
    c.run(async () => {
      Keyboard.dismiss();
      const name = query.trim();
      if (!name) throw new Error('Enter a place or tap the map.');
      const parsed = parseReportCoordinates(name);
      if (parsed) {
        choose(formatCoordinates(parsed));
        return;
      }
      if (Platform.OS === 'android' && !(await Location.requestForegroundPermissionsAsync()).granted)
        throw new Error('Choose a point on the map or continue with the place name.');
      const [found] = await Location.geocodeAsync(name);
      if (!found) throw new Error('Place not found. Tap the map or continue with the place name.');
      c.setValue('reportLocation', formatCoordinates(found));
    });
  }
  return (
    <Frame id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={68}>
        <View style={s.row}>
          <SmallButton label="Back" onPress={c.back} />
          <Text style={s.tag}>{animal ? 'Report rare species' : 'Report pollution'}</Text>
        </View>
        <Text style={s.label}>{animal ? 'STEP 3 / 4' : 'STEP 2 / 6'}</Text>
        <View style={s.track}>
          <View style={[s.progress, { width: animal ? '75%' : '33%' }]} />
        </View>
        <Text style={styles.heading}>{animal ? 'Where did you see it?' : 'Mark the location'}</Text>
        <TextInput
          accessibilityLabel="Address or coordinates"
          placeholder="Search address or place"
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            c.setValue('reportLocation', value);
          }}
          onSubmitEditing={search}
          returnKeyType="search"
          style={s.field}
        />
        <View style={s.row}>
          <SmallButton label="Find on map" onPress={search} />
          <SmallButton label="Use my location" onPress={locate} />
        </View>
        <View style={s.map}>
          <ReportLocationMap location={location} onPick={(p) => choose(formatCoordinates(p))} />
        </View>
        <Text style={styles.body}>
          {point
            ? 'Selected pin · ' + formatCoordinates(point)
            : location || 'Tap the map to place the pin, then drag it to adjust.'}
        </Text>
        {animal && (
          <>
            <Text style={s.label}>Sighting date & time</Text>
            <TextInput
              accessibilityLabel="Sighting date and time"
              value={v.observedAt || ''}
              onChangeText={(t) => c.setValue('observedAt', t)}
              style={s.field}
            />
            <Text style={s.label}>Behavior / notes</Text>
            <TextInput
              accessibilityLabel="Behavior and notes"
              placeholder="What did you observe?"
              multiline
              value={v.observation || ''}
              onChangeText={(t) => c.setValue('observation', t)}
              style={[s.field, { minHeight: 66 }]}
            />
          </>
        )}
        <View style={s.privacy}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>Share an approximate pin</Text>
            <Text style={styles.body}>
              {!point
                ? 'Select a pin to share the area after review.'
                : animal
                  ? 'After review, others can see a broad area, about 11 km across.'
                  : 'After review, others can see the area rounded to about 1 km.'}{' '}
              Your notes and photos stay private.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Share an approximate pin after review"
            disabled={!point}
            value={!!point && v.shareMapPin === 'yes'}
            onValueChange={(on) => c.setValue('shareMapPin', on ? 'yes' : '')}
          />
        </View>
        <SmallButton
          label={animal ? 'Review sighting' : 'Confirm location'}
          selected
          onPress={c.binding.actions[animal ? '255:871' : '242:4769']}
        />
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  tag: {
    backgroundColor: '#a5e0f2',
    paddingHorizontal: 17,
    paddingVertical: 8,
    borderRadius: 17,
    color: '#284e60',
    fontSize: 18,
    fontFamily: 'AfacadFlux_700Bold',
  },
  label: { fontSize: 15, color: '#395969', fontFamily: 'AfacadFlux_600SemiBold' },
  track: { height: 5, borderRadius: 4, backgroundColor: '#e1f1f5' },
  progress: { height: 5, borderRadius: 4, backgroundColor: '#43c4d6' },
  field: {
    borderColor: '#cbdce3',
    borderWidth: 1,
    borderRadius: 11,
    minHeight: 45,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#203e4c',
    fontSize: 16,
    fontFamily: 'AfacadFlux_400Regular',
  },
  map: { height: 205, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e2f3f8' },
  privacy: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#eaf8fb',
    borderRadius: 14,
  },
});
