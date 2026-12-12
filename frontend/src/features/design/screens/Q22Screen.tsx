import { ScreenHeader } from '../ScreenHeader';
import { tr, uiLocale } from '../../../i18n/messages';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import {
  Animated,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SmallButton, useLiveData } from '../live';
import { currentMapLocation } from '../FilterPanels';
import OceanMap from '../OceanMap';
import {
  distanceKm,
  eventCoordinates,
  formatCoordinates,
  parseReportCoordinates,
} from '../reportLocation';
import { sharedTitle } from '../mapResults';
import { shareText } from '../share';

const modes = [
  ['walking', 'Walking'],
  ['two-wheeler', 'Motorbike'],
  ['driving', 'Car'],
  ['bicycling', 'Cycling'],
] as const;

export function Q22Screen() {
  const { c, data, loading } = useLiveData();
  const { mapKind, reportId, eventId, mapOrigin, travelMode = 'walking' } = c.values;
  const event = mapKind === 'event' && data.events.find((e) => e.id === eventId);
  const report = mapKind === 'report' && data.reports.find((r) => r.id === reportId);
  const shared = mapKind === 'report' && !report && data.sharedPins.find((r) => r.id === reportId);
  const observation = mapKind === 'observation' && data.observations.find((o) => o.id === reportId);
  const target = event || report || shared || observation;
  const title = shared ? sharedTitle(shared) : (event || report || observation || undefined)?.title;
  const coordinate = event
    ? eventCoordinates(event)
    : report
      ? parseReportCoordinates(report.location)
      : shared || observation || undefined;
  const place = coordinate
    ? formatCoordinates(coordinate)
    : (event || report || undefined)?.location;
  const approximate = !!shared || (observation && observation.kind === 'wildlife');
  const wildlifeArea =
    (shared && shared.category === 'animal') || (observation && observation.kind === 'wildlife');
  const originPoint = parseReportCoordinates(mapOrigin || '');
  const [reversed, setReversed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { height, fontScale } = useWindowDimensions();
  const mapRatio = useRef(new Animated.Value(0)).current;
  const dragStart = useRef(0);
  const compactHeight = Math.max(170, Math.min(280, height * 0.29));
  const travel = Math.max(100, height * 0.49 - compactHeight);
  const [dragging, setDragging] = useState(false);
  const settle = useCallback(
    (next: boolean) => {
      setDragging(false);
      setCollapsed(next);
      mapRatio.setValue(next ? 1 : 0);
    },
    [mapRatio],
  );
  const grip = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          dragStart.current = collapsed ? 1 : 0;
          setDragging(true);
        },
        onPanResponderMove: (_, g) => {
          mapRatio.setValue(Math.max(0, Math.min(1, dragStart.current + g.dy / travel)));
        },
        onPanResponderRelease: (_, g) => {
          const next = Math.abs(g.vy) > 0.6 ? g.vy > 0 : dragStart.current + g.dy / travel >= 0.5;
          settle(next);
        },
        onPanResponderTerminate: () => settle(collapsed),
      }),
    [collapsed, mapRatio, settle, travel],
  );
  const from = reversed ? place : mapOrigin;
  const to = reversed ? mapOrigin : place;
  const route =
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(to || '') +
    (from ? '&origin=' + encodeURIComponent(from) : '') +
    '&travelmode=' +
    encodeURIComponent(travelMode);
  const address = event ? event.location : report ? report.location : undefined;
  const summary = observation
    ? observation.subtitle
    : address && !parseReportCoordinates(address)
      ? address
      : '';
  const distance = coordinate && originPoint ? distanceKm(originPoint, coordinate) : undefined;
  function swap() {
    c.run(async () => {
      if (!reversed && !originPoint) c.setValue('mapOrigin', await currentMapLocation());
      setReversed((value) => !value);
    });
  }
  const originLabel = tr('Your current location');
  const targetLabel = title || place || '';
  // Leave room to scroll on short landscape windows and with very large accessibility text.
  const pinActions = height >= 540 && fontScale <= 1.8;
  const actions = (
    <View style={s.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Start navigation')}
        onPress={() => c.run(() => Linking.openURL(route + '&dir_action=navigate'))}
        style={[s.action, s.start]}
      >
        <Text style={[s.actionText, s.startText]}>{tr('Start navigation')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Share route')}
        onPress={() => c.run(() => shareText(route).then(() => {}))}
        style={s.action}
      >
        <Text style={s.actionText}>{tr('Share route')}</Text>
      </Pressable>
    </View>
  );
  return (
    <SafeAreaView testID="frame-403:3026" style={s.page}>
      <ScreenHeader title={tr('Directions')} />
      {target && place && !wildlifeArea ? (
        <>
          <ScrollView
            style={s.scroll}
            scrollEnabled={!dragging}
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={s.header}>
              <View style={s.endpoints}>
                <Text
                  accessibilityLabel={tr('From: {value}', {
                    value: reversed ? targetLabel : originLabel,
                  })}
                  style={s.field}
                >
                  {reversed ? targetLabel : originLabel}
                </Text>
                <Text
                  accessibilityLabel={tr('To: {value}', {
                    value: reversed ? originLabel : targetLabel,
                  })}
                  style={s.field}
                >
                  {reversed ? originLabel : targetLabel}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Swap origin and destination')}
                onPress={swap}
                style={s.iconButton}
              >
                <Image
                  source={require('../../../../assets/figma/mobile/4fb60.svg')}
                  style={s.icon}
                />
              </Pressable>
            </View>
            <View style={s.modes}>
              {modes.map(([key, label]) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={tr(label)}
                  accessibilityState={{ selected: key === travelMode }}
                  aria-selected={key === travelMode}
                  onPress={() => c.setValue('travelMode', key)}
                  style={s.modeTouch}
                >
                  <View style={[s.mode, key === travelMode && s.selected]}>
                    <Text style={s.modeText}>{tr(label)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
            {coordinate && (
              <Animated.View
                style={[
                  s.map,
                  {
                    height: mapRatio.interpolate({
                      inputRange: [0, 1],
                      outputRange: [compactHeight, compactHeight + travel],
                    }),
                  },
                ]}
              >
                <OceanMap
                  places={[
                    { id: target.id, title: targetLabel, coordinate, color: '#0186a8' },
                    ...(originPoint
                      ? [
                          {
                            id: 'origin',
                            title: originLabel,
                            coordinate: originPoint,
                            color: '#206bd2',
                          },
                        ]
                      : []),
                  ]}
                  onSelect={() => {}}
                  interactiveControls={false}
                />
              </Animated.View>
            )}
            <View style={[s.panel, !coordinate && s.noOverlap]}>
              <View testID="route-sheet-grip" {...grip.panHandlers}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    collapsed ? tr('Expand route details') : tr('Collapse route details')
                  }
                  accessibilityState={{ expanded: !collapsed }}
                  onPress={() => settle(!collapsed)}
                  style={s.handleTouch}
                >
                  <View style={s.handle} />
                </Pressable>
              </View>
              <Text accessibilityRole="header" style={s.heading}>
                {tr('Route to {value}', { value: reversed ? tr('your location') : targetLabel })}
              </Text>
              {!collapsed && (
                <View style={s.card}>
                  <Text style={s.cardTitle}>
                    {approximate
                      ? tr('Approximate area')
                      : observation
                        ? tr('Coastal sampling site')
                        : event
                          ? tr('Event location')
                          : tr('Report location')}
                  </Text>
                  {!!summary && <Text style={s.body}>{summary}</Text>}
                  {!!coordinate && (
                    <Text selectable style={s.body}>
                      {formatCoordinates(coordinate)}
                    </Text>
                  )}
                  {distance !== undefined && (
                    <Text style={s.body}>
                      {tr('{value} km in a straight line', {
                        value: distance.toLocaleString(uiLocale(), {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        }),
                      })}
                    </Text>
                  )}
                  <Text style={s.hint}>{tr('Open Maps for directions and travel time.')}</Text>
                </View>
              )}
              <Pressable
                accessibilityRole="link"
                onPress={() => c.run(() => Linking.openURL(route))}
                style={s.external}
              >
                <Text style={s.externalText}>{tr('Open external map app')}</Text>
              </Pressable>
            </View>
            {!pinActions && actions}
          </ScrollView>
          {pinActions && actions}
        </>
      ) : (
        <View style={s.empty}>
          <Text style={s.body}>
            {loading
              ? tr('Loading location…')
              : wildlifeArea
                ? tr('This observation covers an approximate wildlife area.')
                : tr('Choose a mapped location to get directions.')}
          </Text>
          <SmallButton label={tr('View activities')} onPress={() => c.go('403:2866')} />
        </View>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 34, height: 34 },
  endpoints: { flex: 1, gap: 8 },
  field: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#979ea2',
    borderRadius: 8,
    color: '#212a30',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    lineHeight: 21,
  },
  modes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 16,
  },
  modeTouch: { flexGrow: 1, minHeight: 44, justifyContent: 'center' },
  mode: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#cdd2d6',
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  selected: { backgroundColor: '#9de1eb', borderColor: '#0186a8' },
  modeText: { fontFamily: 'AfacadFlux_500Medium', fontSize: 16, color: '#16262c' },
  map: { backgroundColor: '#eaf5f8' },
  panel: {
    flexGrow: 1,
    marginTop: -22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    gap: 9,
  },
  noOverlap: { marginTop: 0 },
  handleTouch: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  handle: { width: 56, height: 8, borderRadius: 8, backgroundColor: '#0186a8' },
  heading: { color: '#087490', fontFamily: 'AfacadFlux_700Bold', fontSize: 25, lineHeight: 30 },
  card: {
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderRadius: 16,
    borderColor: '#c9e4ed',
    backgroundColor: '#eff9fc',
  },
  cardTitle: { color: '#172931', fontFamily: 'AfacadFlux_700Bold', fontSize: 18 },
  body: { color: '#283d48', fontFamily: 'AfacadFlux_400Regular', fontSize: 16, lineHeight: 21 },
  hint: { color: '#506775', fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    paddingTop: 10,
    paddingBottom: 4,
    paddingHorizontal: 16,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#bdd4dd',
    backgroundColor: '#fff',
  },
  action: {
    flexGrow: 1,
    maxWidth: '100%',
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderWidth: 1,
    borderRadius: 18,
    borderColor: '#00738a',
  },
  actionText: {
    textAlign: 'center',
    color: '#00677d',
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 17,
  },
  start: { backgroundColor: '#006e84', borderColor: '#006e84' },
  startText: { color: '#fff' },
  external: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  externalText: {
    color: '#42535c',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    textDecorationLine: 'underline',
  },
  empty: { padding: 20, alignItems: 'flex-start', gap: 14 },
});
