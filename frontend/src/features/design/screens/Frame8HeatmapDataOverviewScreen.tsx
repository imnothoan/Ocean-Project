import { tr } from '../../../i18n/messages';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Frame } from '../components';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from '../live';
import OceanMap from '../OceanMap';
import { mapItems, mapPin } from '../mapResults';
import { clusterPlaces } from '../mapClusters';

export function Frame8HeatmapDataOverviewScreen() {
  const { c, data, loading } = useLiveData();
  const [days, setDays] = useState('30'),
    [urgent, setUrgent] = useState(false);
  const rows = mapItems(
    data.reports,
    [],
    { mapDays: days, mapSeverity: urgent ? 'Urgent' : '' },
    Date.now(),
    data.sharedPins,
  ).filter((r) => r.pinType !== 'animal' && !!r.coordinate);
  const places = rows.map((r) => ({ id: r.id, title: r.title, coordinate: r.coordinate!, ...mapPin(r), weight: 1 }));
  const sectors = clusterPlaces(places, 0.16).sort((a, b) => b.members.length - a.members.length);
  const open = (id: string) => {
    c.setValue('mapKind', 'report');
    c.setValue('reportId', id);
    c.setValue('evidenceIndex', '0');
    c.go('562:828');
  };
  return (
    <Frame id="311:1093" width={393} height={852} background="#fff">
      <FlowSection top={69}>
        <View style={styles.actions}>
          <SmallButton label={tr('Back')} onPress={c.back} />
          <Text style={styles.heading}>{tr('Pollution heatmap')}</Text>
        </View>
        <View style={styles.actions}>
          {[
            ['7', '7 days'],
            ['30', '30 days'],
            ['', 'All time'],
          ].map(([key, title]) => (
            <SmallButton
              key={title}
              label={tr(title)}
              selected={days === key}
              onPress={() => setDays(key)}
            />
          ))}
        </View>
        <View style={styles.actions}>
          <SmallButton label={tr('All levels')} selected={!urgent} onPress={() => setUrgent(false)} />
          <SmallButton label={tr('Urgent')} selected={urgent} onPress={() => setUrgent(true)} />
        </View>
        <View style={{ height: 300, borderRadius: 14, overflow: 'hidden', backgroundColor: '#e5f4f8' }}>
          <OceanMap places={places} density onSelect={open} />
        </View>
        <Text style={styles.body}>
          {tr('{length} mapped reports · Darker areas contain more reports.', { length: places.length })}
        </Text>
        <Text style={styles.heading}>{tr('Areas with the most reports')}</Text>
        {sectors.map((g) => (
          <ListRow
            key={g.key}
            title={g.coordinate.latitude.toFixed(2) + '°, ' + g.coordinate.longitude.toFixed(2) + '°'}
            description={tr('{length} reports', { length: g.members.length })}
          >
            <View style={styles.actions}>
              {g.members.map((m) => (
                <SmallButton key={m.id} label={m.title} onPress={() => open(m.id)} />
              ))}
            </View>
          </ListRow>
        ))}
        {sectors.length === 0 && (
          <Text style={styles.body}>
            {loading ? tr('Loading reports…') : tr('No mapped pollution reports for these filters.')}
          </Text>
        )}
      </FlowSection>
    </Frame>
  );
}
