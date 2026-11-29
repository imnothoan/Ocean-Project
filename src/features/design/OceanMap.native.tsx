import { useEffect, useRef, useState } from 'react';
import MapView, { Marker } from 'react-native-maps';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { MapViewProps } from './mapViewTypes';

export default function OceanMap({ places, onSelect, focus, interactiveControls = true }: MapViewProps) {
  const ref = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const region = useRef({
    latitude: 16.06,
    longitude: 108.24,
    latitudeDelta: 0.13,
    longitudeDelta: 0.11,
  });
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
    if (points.length === 1)
      ref.current?.animateToRegion({ ...points[0], latitudeDelta: 0.025, longitudeDelta: 0.025 }, 200);
    if (points.length > 1)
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
        }}
        zoomControlEnabled={false}
        toolbarEnabled={false}
        style={StyleSheet.absoluteFill}
      >
        {places.map((p) => (
          <Marker
            key={p.id}
            coordinate={p.coordinate}
            title={p.title}
            pinColor={p.color}
            onPress={() => onSelect(p.id)}
            onCalloutPress={() => onSelect(p.id)}
          />
        ))}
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
