import { tr } from '../../i18n/messages';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import MapView, { Marker, Circle } from 'react-native-maps';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { HomeMapCamera } from './homeMapCamera';
import { pinArtwork } from './pinArtwork';
import { clusterPlaces, neighborhoodRegion } from './mapClusters';
import type { MapViewProps } from './mapViewTypes';

export default function OceanMap({
  places,
  onSelect,
  focus,
  onCluster,
  density = false,
  interactiveControls = true,
  bounds,
  zoomPosition,
}: MapViewProps) {
  const ref = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const homeCamera = useContext(HomeMapCamera);
  const restoredCamera = useRef(homeCamera?.current);
  const area = bounds && {
    latitude: (bounds[0][0] + bounds[1][0]) / 2,
    longitude: (bounds[0][1] + bounds[1][1]) / 2,
    latitudeDelta: Math.abs(bounds[1][0] - bounds[0][0]) * 1.1,
    longitudeDelta: Math.abs(bounds[1][1] - bounds[0][1]) * 1.1,
  };
  const region = useRef(restoredCamera.current?.region ?? area ?? {
    latitude: 16.06,
    longitude: 108.24,
    latitudeDelta: 0.13,
    longitudeDelta: 0.11,
  });
  const [span, setSpan] = useState(region.current.longitudeDelta);
  const clustered = !!onCluster || density;
  const groups = useMemo(
    () => clustered
      ? clusterPlaces(places, span)
      : places.map((p) => ({ key: p.id, members: [p], coordinate: p.coordinate })),
    [clustered, places, span],
  );
  const maxWeight = density
    ? Math.max(1, ...groups.map((g) => g.members.reduce((n, p) => n + (p.weight ?? 1), 0)))
    : 1;
  const latest = useRef(places);
  latest.current = places;
  const signature = useMemo(
    () => places.map((p) => p.coordinate.latitude + ',' + p.coordinate.longitude).join('|'),
    [places],
  );
  useEffect(() => {
    if (!ready) return;
    if (focus) {
      ref.current?.animateToRegion({ ...focus.point, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 250);
      return;
    }
    const points = latest.current.map((p) => p.coordinate);
    if (!points.length) return;
    const previous = restoredCamera.current;
    restoredCamera.current = null;
    if (previous?.places === signature) return;
    const neighborhood = neighborhoodRegion(points);
    if (neighborhood) ref.current?.animateToRegion(neighborhood, 200);
    else if (points.length > 1)
      ref.current?.fitToCoordinates(points, {
        animated: false,
        edgePadding: { top: 65, left: 28, right: 62, bottom: 50 },
      });
  }, [ready, signature, focus]);
  function zoom(factor: number) {
    const r = region.current;
    const next = {
      ...r,
      latitudeDelta: Math.min(120, Math.max(0.001, r.latitudeDelta * factor)),
      longitudeDelta: Math.min(180, Math.max(0.001, r.longitudeDelta * factor)),
    };
    region.current = next;
    ref.current?.animateToRegion(next, 180);
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={ref}
        accessibilityLabel={tr('Coastal map')}
        onMapReady={() => setReady(true)}
        initialRegion={region.current}
        onRegionChangeComplete={(r) => {
          if (r.latitudeDelta <= 0 || r.longitudeDelta <= 0) return;
          region.current = r;
          if (homeCamera && signature) homeCamera.current = { region: r, places: signature };
          setSpan(r.longitudeDelta);
        }}
        zoomControlEnabled={false}
        toolbarEnabled={false}
        style={StyleSheet.absoluteFill}
      >
        {density &&
          groups.map((g) => {
            const intensity = g.members.reduce((n, p) => n + (p.weight ?? 1), 0) / maxWeight;
            const size = Math.max(85, Math.min(26000, span * 5000));
            return [1, 0.62, 0.32].map((fraction, i) => (
              <Circle
                key={g.key + '-heat-' + i}
                center={g.coordinate}
                radius={size * fraction}
                strokeWidth={0}
                fillColor={
                  [
                    'rgba(244,188,74,0.24)',
                    'rgba(240,131,51,0.35)',
                    intensity > 0.6 ? 'rgba(205,64,48,0.70)' : 'rgba(235,142,51,0.65)',
                  ][i]
                }
              />
            ));
          })}
        {groups.map((g) => {
          const first = g.members[0],
            isCluster = g.members.length > 1;
          const pin = !isCluster && first.pin ? pinArtwork[first.pin] : undefined;
          const press = () =>
            isCluster && onCluster ? onCluster(g.members.map((m) => m.id)) : onSelect(first.id);
          return (
            <Marker
              key={isCluster ? 'cluster-' + g.key : first.id}
              coordinate={g.coordinate}
              title={isCluster ? tr('{length} activities', { length: g.members.length }) : first.title}
              pinColor={first.color}
              image={Platform.OS === 'android' ? pin : undefined}
              centerOffset={pin ? { x: 0, y: -14 } : undefined}
              onPress={press}
            >
              {Platform.OS === 'ios' && pin && (
                <View collapsable={false} style={s.pin}>
                  <Image source={pin} style={s.pin} contentFit="contain" />
                </View>
              )}
              {isCluster && (
                <View collapsable={false} style={s.cluster}>
                  <Text style={s.count}>{g.members.length}</Text>
                </View>
              )}
            </Marker>
          );
        })}
        {focus && <Marker coordinate={focus.point} title={tr('Your position')} pinColor="#167cca" />}
      </MapView>
      {interactiveControls && (
        <View style={[s.zoom, zoomPosition && { ...zoomPosition, top: undefined }]}>
          {[
            [0.5, 'Zoom in', '+'],
            [2, 'Zoom out', '−'],
          ].map(([factor, label, mark]) => (
            <Pressable
              key={String(label)}
              accessibilityRole="button"
              accessibilityLabel={tr(String(label))}
              onPress={() => zoom(Number(factor))}
              style={[s.button, zoomPosition && s.placedButton]}
            >
              <Text style={s.mark}>{mark}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  pin: { width: 20, height: 28 },
  cluster: {
    width: 32,
    height: 32,
    borderWidth: 3,
    borderColor: '#0a7188',
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#075c70' },

  zoom: {
    position: 'absolute',
    right: 9,
    top: '44%',
    borderRadius: 15,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#b3c7ce',
  },
  button: { width: 36, height: 37, alignItems: 'center', justifyContent: 'center' },
  placedButton: { width: 44, height: 44 },
  mark: { fontSize: 23, color: '#2f4c59' },
});
