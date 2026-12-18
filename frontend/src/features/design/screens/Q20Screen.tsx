import { statusLabel } from '../ReportStatus';
import { BrandHeader, SearchRow } from '../ScreenHeader';
import { mapFilterKeys } from '../eventFilters';
import { tr } from '../../../i18n/messages';
import { memo, useContext, useMemo, useState } from 'react';
import { SceneActive } from '../PhoneTabScenes';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PhoneTabPage } from '../components';
import OceanMap from '../OceanMap';
import { mapPin, visibleMapItems, type MapItem } from '../mapResults';
import { currentMapLocation } from '../FilterPanels';
import { SlidingSheet } from '../SlidingSheet';
import { parseReportCoordinates } from '../reportLocation';
import { useLiveData } from '../live';
import { ReportEvidence } from '../ReportEvidence';
import { eventPhotoUrl } from '../eventPhotos';
import { albumCard } from '../../../lib/storage';
import type { CameraFocus } from '../mapViewTypes';

// Bottom-right stack, from the map's bottom edge: List view, then locate, then zoom, 12 apart.
// List view sits at 24, not 16, so it clears the 18px Leaflet attribution line on web.
const stack = { right: 16, list: 24, locate: 24 + 44 + 12, zoom: 24 + 44 + 12 + 42 + 12 };

const icons = {
  layers: require('../../../../assets/figma/mobile/6d937.svg'),
  legend: require('../../../../assets/figma/mobile/cdd96.svg'),
};
export function Q20Screen() {
  const live = useLiveData();
  const { c, data } = live;
  const v = c.values;
  const focused = useContext(SceneActive);
  const results = useMemo(
    () => visibleMapItems(data, v),
    [
      data.events, data.observations, data.sharedPins, data.reports, focused,
      v.mapOrigin, v.mapLayer, v.mapSearch, v.mapDays, v.mapRadius,
      v.mapStatus, v.mapCategories, v.mapSeverity, v.mapSort,
    ],
  );
  return <MapContent live={live} results={results} />;
}

// With the same data and filters, time can only remove or reorder results.
// Avoid replacing native map annotations on every focus change.
const MapContent = memo(function MapContent({ live: { c, loading }, results }: {
  live: ReturnType<typeof useLiveData>; results: MapItem[];
}) {
  const v = c.values;
  const [layers, setLayers] = useState(false);
  const [cluster, setCluster] = useState<string[]>([]);
  const [focus, setFocus] = useState<CameraFocus>();
  const selected =
    results.find((r) => r.kind === v.mapKind && r.id === (r.kind === 'event' ? v.eventId : v.reportId)) ??
    results.find((r) => r.coordinate) ??
    results[0];
  const pins = useMemo(() => results.flatMap((r) =>
    r.coordinate
      ? [{ id: r.id, title: r.title, coordinate: r.coordinate, ...mapPin(r) }]
      : [],
  ), [results]);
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
  function button(label: string, onPress: () => void, art?: number, id?: string) {
    return (
      <Pressable
        testID={id}
        accessibilityRole="button"
        accessibilityLabel={tr(label)}
        onPress={onPress}
        style={s.tool}
      >
        {art && <Image source={art} contentFit="contain" style={s.smallIcon} />}
        <Text style={s.toolText}>{tr(label)}</Text>
      </Pressable>
    );
  }
  return (
    <PhoneTabPage id="403:2759" scroll={false} header={
      <BrandHeader>
        <SearchRow id="403:2823" label={tr('Search map')} placeholder={tr('Search the map')}
          value={v.mapSearch} open={() => {
            c.setValue('mapQuery', v.mapSearch || '');
            c.go('292:3681');
          }}
          filter={{ id: '403:2819', label: tr('Filter'),
            active: mapFilterKeys.some(key => !!v[key]), open: () => c.go('292:3312') }} />
      </BrandHeader>
    }>
      <View style={s.map}>
        <OceanMap
          places={pins}
          onCluster={setCluster}
          focus={focus}
          zoomPosition={{ right: stack.right, bottom: stack.zoom }}
          onSelect={(id) => {
            const row = results.find((r) => r.id === id);
            if (row) choose(row);
          }}
        />
        <View style={s.tools}>
          {button(tr('Layers'), () => setLayers(true), icons.layers, '403:2798')}
          {button(tr('Legend'), () => c.go('292:3829'), icons.legend, '403:2802')}
        </View>
        <View style={s.locate}>
          <Pressable
            testID="403:2786"
            accessibilityRole="button"
            accessibilityLabel={tr('Center map on my location')}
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
          <Pressable
            testID="403:2792"
            accessibilityRole="button"
            accessibilityLabel={tr('List view')}
            onPress={() => {
              c.setValue('listStatus', '');
              c.go('403:2866');
            }}
            style={({ pressed }) => [s.listView, pressed && s.listPressed]}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round">
              <Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
            </Svg>
            <Text style={s.listText}>{tr('List view')}</Text>
          </Pressable>
        </View>
      </View>
      <View style={s.preview}>
        {selected?.photo && (
          <View style={s.thumb}>
            {selected.kind === 'report' ? (
              <ReportEvidence path={selected.photo} thumbnail />
            ) : (
              <Image
                source={{ uri: albumCard(eventPhotoUrl(selected.photo)) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            )}
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.name} numberOfLines={2}>
            {selected?.title || (loading ? tr('Loading activities…') : tr('Explore the coast'))}
          </Text>
          <Text style={s.body} numberOfLines={2}>
            {selected?.location ||
              (results.length ? tr('Select an activity') : tr('No matching reports or events.'))}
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
              <Text style={s.link}>{tr('View details ›')}</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Text style={s.caption}>
        {tr('{length} mapped {value}', {
          length: pins.length,
          value: pins.length === 1 ? tr('location') : tr('locations'),
        })}
      </Text>
      {cluster.length > 0 && (
        <SlidingSheet
          id="map-cluster"
          edge="bottom"
          title={tr('Activities here')}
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
                      {tr(r.category)} · {statusLabel(r.status)}
                    </Text>
                  </Pressable>
                ))}
            </View>
          )}
        </SlidingSheet>
      )}
      {layers && (
        <SlidingSheet
          id="map-layers"
          title={tr('Map layers')}
          edge="bottom"
          onClose={() => setLayers(false)}
        >
          {(dismiss) => (
            <View style={{ gap: 8 }}>
              {[
                ['', 'All map locations'],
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
                  <Text style={s.name}>{tr(label)}</Text>
                </Pressable>
              ))}
              <Pressable
                accessibilityRole="button"
                style={s.layer}
                onPress={() => dismiss(() => c.go('311:1093'))}
              >
                <Text style={s.name}>{tr('Report density')}</Text>
              </Pressable>
            </View>
          )}
        </SlidingSheet>
      )}
    </PhoneTabPage>
  );
}, (a, b) => a.live === b.live && a.results.length === b.results.length &&
  a.results.every((item, i) => item.id === b.results[i].id && item.kind === b.results[i].kind));
const s = StyleSheet.create({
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
  locate: { position: 'absolute', right: stack.right, bottom: stack.locate },
  mapBottom: { position: 'absolute', right: stack.right, bottom: stack.list },
  listView: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#006e84',
    ...Platform.select({
      ios: { shadowColor: '#06282f', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 8 },
      android: { elevation: 6 },
      web: { boxShadow: '0 3px 10px rgba(6,40,50,0.35)' },
    }),
  },
  listPressed: { backgroundColor: '#005a6c' },
  listText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, color: '#fff' },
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
