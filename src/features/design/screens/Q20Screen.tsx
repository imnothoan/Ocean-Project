import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PhoneTabPage } from '../components';
import OceanMap from '../OceanMap';
import { visibleMapItems, type MapItem } from '../mapResults';
import { currentMapLocation } from '../FilterPanels';
import { SlidingSheet } from '../SlidingSheet';
import { parseReportCoordinates } from '../reportLocation';
import { useLiveData } from '../live';
import { ReportEvidence } from '../ReportEvidence';
import { eventPhotoUrl } from '../eventPhotos';
import type { CameraFocus } from '../mapViewTypes';

function pinColor(item: MapItem) {
  if (item.status === 'resolved') return '#15876e';
  if (item.kind === 'observation') return '#356c98';
  if (item.kind === 'event') return '#e29a28';
  return ['High', 'Critical', 'Urgent'].includes(item.severity) ? '#c6463b' : '#e16b57';
}
const icons = {
  search: require('../../../../assets/figma/mobile/02e4c.svg'),
  filters: require('../../../../assets/figma/mobile/1ad76.svg'),
  layers: require('../../../../assets/figma/mobile/6d937.svg'),
  legend: require('../../../../assets/figma/mobile/cdd96.svg'),
  bell: require('../../../../assets/figma/mobile/c0283.svg'),
};
export function Q20Screen() {
  const { c, data, loading } = useLiveData();
  const v = c.values;
  const [layers, setLayers] = useState(false);
  const [cluster, setCluster] = useState<string[]>([]);
  const [focus, setFocus] = useState<CameraFocus>();
  const results = visibleMapItems(data, v);
  const selected =
    results.find((r) => r.kind === v.mapKind && r.id === (r.kind === 'event' ? v.eventId : v.reportId)) ??
    results.find((r) => r.coordinate) ??
    results[0];
  const pins = results.flatMap((r) =>
    r.coordinate
      ? [{ id: r.id, title: r.title, coordinate: r.coordinate, color: pinColor(r), kind: r.pinType }]
      : [],
  );
  const unread = data.notifications.filter((n) => !n.read_at).length;
  function choose(row: MapItem) {
    c.setValue('mapKind', row.kind);
    c.setValue(row.kind === 'event' ? 'eventId' : 'reportId', row.id);
    c.setValue('evidenceIndex', '0');
  }
  function locate() {
    c.run(async () => {
      const value = await currentMapLocation();
      const point = parseReportCoordinates(value);
      if (point) {
        c.setValue('mapOrigin', value);
        setFocus({ point });
      }
    });
  }
  function button(label: string, onPress: () => void, art?: number, id?: string, highlight = false) {
    return (
      <Pressable
        testID={id}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={[s.tool, highlight && s.highlight]}
      >
        {art && <Image source={art} contentFit="contain" style={s.smallIcon} />}
        <Text style={s.toolText}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <PhoneTabPage id="403:2759" scroll={false}>
      <View style={s.row}>
        <Text accessibilityRole="header" style={s.brand}>
          <Text style={{ color: '#0186a8' }}>Blue</Text>Citizen
        </Text>
        <Pressable
          testID="1378:689"
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          onPress={() => c.go('1358:343')}
          style={s.circle}
        >
          <Image source={icons.bell} style={s.smallIcon} />
        </Pressable>
      </View>
      <View style={[s.row, { marginVertical: 8 }]}>
        <Pressable
          testID="403:2823"
          accessibilityRole="button"
          accessibilityLabel="Search map"
          style={s.search}
          onPress={() => {
            c.setValue('mapQuery', v.mapSearch || '');
            c.go('292:3681');
          }}
        >
          <Image source={icons.search} style={s.smallIcon} />
          <Text numberOfLines={1} style={[s.body, { flex: 1 }]}>
            {v.mapSearch || 'Search locations, pollution, wildlife…'}
          </Text>
        </Pressable>
        {button('Filter', () => c.go('292:3312'), icons.filters, '403:2819', true)}
      </View>
      <View style={s.map}>
        <OceanMap
          places={pins}
          onCluster={setCluster}
          focus={focus}
          onSelect={(id) => {
            const row = results.find((r) => r.id === id);
            if (row) choose(row);
          }}
        />
        <View style={s.tools}>
          {button('Layers', () => setLayers(true), icons.layers, '403:2798')}
          {button('Legend', () => c.go('292:3829'), icons.legend, '403:2802')}
        </View>
        <View style={s.locate}>
          <Pressable
            testID="403:2786"
            accessibilityRole="button"
            accessibilityLabel="Center map on my location"
            onPress={locate}
            style={s.circle}
          >
            <Image
              source={require('../../../../assets/figma/mobile/084f2.svg')}
              contentFit="contain"
              style={s.smallIcon}
            />
          </Pressable>
        </View>
        <View pointerEvents="box-none" style={s.mapBottom}>
          {button(unread + ' alerts', () => c.go('230:2075'), icons.bell, '403:2814')}
          {button(
            'List view',
            () => {
              c.setValue('listStatus', '');
              c.go('403:2866');
            },
            undefined,
            '403:2792',
            true,
          )}
        </View>
      </View>
      <View style={s.preview}>
        {selected?.photo && (
          <View style={s.thumb}>
            {selected.kind === 'report' ? (
              <ReportEvidence path={selected.photo} />
            ) : (
              <Image
                source={{ uri: eventPhotoUrl(selected.photo) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            )}
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.name} numberOfLines={2}>
            {selected?.title || (loading ? 'Loading activities…' : 'Explore the coast')}
          </Text>
          <Text style={s.body} numberOfLines={2}>
            {selected?.location ||
              (results.length ? 'Select an activity' : 'No matching reports or events.')}
          </Text>
          {selected && (
            <Pressable
              testID="403:2760"
              accessibilityRole="button"
              onPress={() => {
                choose(selected);
                c.go(selected.kind === 'event' ? '258:735' : '562:828');
              }}
              style={s.detail}
            >
              <Text style={s.link}>View details ›</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Text style={s.caption}>
        {pins.length} mapped {pins.length === 1 ? 'location' : 'locations'}
      </Text>
      {cluster.length > 0 && (
        <SlidingSheet
          id="map-cluster"
          edge="bottom"
          title="Activities here"
          onClose={() => setCluster([])}
        >
          {(dismiss) => (
            <View style={{ gap: 8 }}>
              {results
                .filter((r) => cluster.includes(r.id))
                .map((r) => (
                  <Pressable
                    key={r.id}
                    accessibilityRole="button"
                    style={s.layer}
                    onPress={() =>
                      dismiss(() => {
                        choose(r);
                        c.go(r.kind === 'event' ? '258:735' : '562:828');
                      })
                    }
                  >
                    <Text style={s.name}>{r.title}</Text>
                    <Text style={s.body}>
                      {r.category} · {r.status}
                    </Text>
                  </Pressable>
                ))}
            </View>
          )}
        </SlidingSheet>
      )}
      {layers && (
        <SlidingSheet id="map-layers" title="Map layers" edge="bottom" onClose={() => setLayers(false)}>
          {(dismiss) => (
            <View style={{ gap: 8 }}>
              {[
                ['', 'Reports and events'],
                ['report', 'Reports only'],
                ['event', 'Events only'],
                ['observation', 'Published observations'],
              ].map(([key, label]) => (
                <Pressable
                  key={label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: (v.mapLayer || '') === key }}
                  onPress={() => dismiss(() => c.setValue('mapLayer', key))}
                  style={[s.layer, (v.mapLayer || '') === key && s.highlight]}
                >
                  <Text style={s.name}>{label}</Text>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="button"
                style={s.layer}
                onPress={() => dismiss(() => c.go('311:1093'))}
              >
                <Text style={s.name}>Pollution heatmap</Text>
              </Pressable>
            </View>
          )}
        </SlidingSheet>
      )}
    </PhoneTabPage>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { fontSize: 31, fontFamily: 'AfacadFlux_700Bold', color: '#144957' },
  circle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#adcbd2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallIcon: { width: 19, height: 19 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#c7d4d8',
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 24,
  },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 37,
    borderRadius: 17,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#aec4c9',
    paddingHorizontal: 10,
  },
  highlight: { backgroundColor: '#a8e5dc' },
  toolText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, color: '#203d49' },
  map: {
    flex: 1,
    minHeight: 120,
    borderRadius: 17,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#bdd0d6',
    backgroundColor: '#e8f7fb',
  },
  tools: { position: 'absolute', top: 10, right: 9, gap: 5 },
  locate: { position: 'absolute', right: 9, bottom: 54 },
  mapBottom: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    padding: 11,
    minHeight: 70,
    borderColor: '#d2dfe3',
    borderWidth: 1,
    borderRadius: 15,
  },
  thumb: { width: 58, height: 62, borderRadius: 9, overflow: 'hidden' },
  name: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 18, lineHeight: 22, color: '#162c36' },
  body: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: '#48606c' },
  caption: {
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 14,
    color: '#405965',
  },
  detail: { alignSelf: 'flex-start', paddingVertical: 3 },
  link: { fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold', color: '#076980' },
  layer: { padding: 11, borderRadius: 12, borderWidth: 1, borderColor: '#cedee2' },
});
