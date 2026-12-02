import { useEffect, useRef, useState } from 'react';
import MapView, { Marker, Circle } from 'react-native-maps';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'react-native';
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
}: MapViewProps) {
  const ref = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const region = useRef({
    latitude: 16.06,
    longitude: 108.24,
    latitudeDelta: 0.13,
    longitudeDelta: 0.11,
  });
  const [span, setSpan] = useState(0.11);
  const groups =
    onCluster || density
      ? clusterPlaces(places, span)
      : places.map((p) => ({ key: p.id, members: [p], coordinate: p.coordinate }));
  const maxWeight = Math.max(1, ...groups.map((g) => g.members.reduce((n, p) => n + (p.weight ?? 1), 0)));
  const latest = useRef(places);
  latest.current = places;
  const signature = places.map((p) => p.coordinate.latitude + ',' + p.coordinate.longitude).join('|');
  useEffect(() => {
    if (!ready) return;
    if (focus) {
      ref.current?.animateToRegion({ ...focus.point, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 250);
      return;
    }
    const points = latest.current.map((p) => p.coordinate);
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
        accessibilityLabel="Coastal map"
        onMapReady={() => setReady(true)}
        initialRegion={region.current}
        onRegionChangeComplete={(r) => {
          region.current = r;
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
          const press = () =>
            isCluster && onCluster ? onCluster(g.members.map((m) => m.id)) : onSelect(first.id);
          return (
            <Marker
              key={isCluster ? 'cluster-' + g.key : first.id}
              coordinate={g.coordinate}
              title={isCluster ? g.members.length + ' activities' : first.title}
              pinColor={first.color}
              onPress={press}
            >
              {(isCluster || first.kind) && (
                <View
                  collapsable={false}
                  style={[s.pin, { borderColor: isCluster ? '#0a7188' : (first.color ?? '#248695') }]}
                >
                  {isCluster ? (
                    <Text style={s.count}>{g.members.length}</Text>
                  ) : (
                    first.kind && (
                      <Image
                        source={pinArtwork[first.kind]}
                        resizeMode="contain"
                        style={{ width: 22, height: 22 }}
                      />
                    )
                  )}
                </View>
              )}
            </Marker>
          );
        })}
        {focus && <Marker coordinate={focus.point} title="Your position" pinColor="#167cca" />}
      </MapView>
      {interactiveControls && (
        <View style={s.zoom}>
          {[
            [0.5, 'Zoom in', '+'],
            [2, 'Zoom out', '−'],
          ].map(([factor, label, mark]) => (
            <Pressable
              key={String(label)}
              accessibilityRole="button"
              accessibilityLabel={String(label)}
              onPress={() => zoom(Number(factor))}
              style={s.button}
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
  pin: {
    width: 32,
    height: 32,
    borderWidth: 3,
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
  mark: { fontSize: 23, color: '#2f4c59' },
});
