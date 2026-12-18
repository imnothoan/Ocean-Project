import { tr } from '../../i18n/messages';
import { useEffect, useRef, useState } from 'react';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SlidingSheet } from './SlidingSheet';
import { eventFilterKeys, mapFilterKeys, organizerFilterKeys } from './eventFilters';
import { formatCoordinates, parseReportCoordinates } from './reportLocation';
import { visibleMapItems } from './mapResults';
import { useLiveData } from './live';
import { pinArtwork } from './pinArtwork';
import type { Values } from './workflow';

export async function currentMapLocation() {
  const access = await Location.requestForegroundPermissionsAsync();
  if (!access.granted)
    throw new Error('Location access is off. You can choose a point on the map or browse without distance.');
  const cached = await Location.getLastKnownPositionAsync({ maxAge: 60000, requiredAccuracy: 50 }).catch(() => null);
  if (cached) return formatCoordinates(cached.coords);
  const timeoutMessage = 'A location fix is taking too long. Try again outdoors or choose a point on the map.';
  return new Promise<string>((resolve, reject) => {
    let finished = false;
    let subscription: Location.LocationSubscription | undefined;
    function stop() {
      finished = true;
      clearTimeout(timer);
      subscription?.remove();
    }
    const timer = setTimeout(() => { stop(); reject(new Error(timeoutMessage)); }, 15000);
    Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced }, fix => {
      if (!finished) { stop(); resolve(formatCoordinates(fix.coords)); }
    }, reason => {
      if (!finished) { stop(); reject(new Error(reason)); }
    }).then(value => {
      subscription = value;
      if (finished) value.remove();
    }).catch(error => { if (!finished) { stop(); reject(error); } });
  });
}
type Option = string | [string, string];
function Options({
  title,
  options,
  value,
  change,
  multi = false,
}: {
  title: string;
  options: Option[];
  value?: string;
  change: (next: string) => void;
  multi?: boolean;
}) {
  const values = (value || '').split('|');
  return (
    <View style={s.group}>
      <Text accessibilityRole="header" style={s.label}>
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.wrap}>
        {options.map((option) => {
          const [key, label] = typeof option === 'string' ? [option, option] : option;
          const selected = values.includes(key);
          const toggle = () =>
            change(
              multi
                ? (selected ? values.filter((k) => k !== key) : [...values.filter(Boolean), key]).join(
                    '|',
                  )
                : selected
                  ? ''
                  : key,
            );
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              aria-selected={selected}
              onPress={toggle}
              style={[s.chip, selected && s.active]}
            >
              <Text style={[s.chipText, selected && s.white]}>{tr(label)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
function Radius({ value, change }: { value?: string; change: (next: string) => void }) {
  return (
    <View style={s.group}>
      <View style={s.row}>
        <Text style={s.label}>{tr('Distance')}</Text>
        <Text style={s.chipText}>{value ? tr('Within {value} km', { value }) : tr('Any distance')}</Text>
      </View>
      <Slider
        accessibilityLabel={tr('Distance in kilometres')}
        accessibilityValue={{
          min: 0,
          max: 50,
          now: Number(value) || 0,
          text: value ? value + ' km' : 'Any distance',
        }}
        minimumValue={0}
        maximumValue={50}
        step={1}
        value={Number(value) || 0}
        onValueChange={(km) => change(km ? String(Math.round(km)) : '')}
        minimumTrackTintColor="#43c4d6"
        maximumTrackTintColor="#f0f2f4"
        thumbTintColor="#43c4d6"
        style={{ width: '100%', height: 38 }}
      />
    </View>
  );
}

// Map filters only (Figma Q - 2, 292:3312). Event and organizer filters keep Options/Radius above.
function MapChoice({
  title,
  options,
  value,
  change,
  strong = false,
}: {
  title: string;
  options: [string, string][];
  value?: string;
  change: (next: string) => void;
  strong?: boolean;
}) {
  const values = (value || '').split('|').filter(Boolean);
  return (
    <View style={q2.group}>
      <Text accessibilityRole="header" style={q2.title}>{title}</Text>
      <View style={q2.chips}>
        {options.map(([key, label]) => {
          const selected = values.includes(key);
          return (
            <Pressable
              key={key}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() =>
                change((selected ? values.filter((k) => k !== key) : [...values, key]).join('|'))
              }
              hitSlop={{ top: 4, bottom: 4 }}
              style={({ pressed }) => [q2.chip, pressed && q2.pressed]}
            >
              <View style={[q2.dot, strong && q2.strong, selected && q2.dotOn]} />
              <Text numberOfLines={1} style={q2.text}>{tr(label)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MapRows({
  title,
  options,
  value,
  change,
  round = false,
}: {
  title: string;
  options: [string, string][];
  value?: string;
  change: (next: string) => void;
  round?: boolean;
}) {
  const values = (value || '').split('|').filter(Boolean);
  return (
    <View style={q2.group}>
      <Text accessibilityRole="header" style={q2.title}>{title}</Text>
      <View>
        {options.map(([key, label]) => {
          const selected = round ? (value || '') === key : values.includes(key);
          return (
            <Pressable
              key={label}
              accessibilityRole={round ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() =>
                change(
                  round
                    ? key
                    : (selected ? values.filter((k) => k !== key) : [...values, key]).join('|'),
                )
              }
              hitSlop={{ top: 2, bottom: 2 }}
              style={({ pressed }) => [q2.row, pressed && q2.pressed]}
            >
              {round ? (
                <View style={[q2.radio, selected && q2.strong]}>
                  {selected && <View style={q2.radioDot} />}
                </View>
              ) : (
                <View style={[q2.box, selected && q2.boxOn]}>
                  {selected && (
                    <Svg width={24} height={24} viewBox="0 0 24 24" style={StyleSheet.absoluteFill}>
                      <Path
                        fill="#fff"
                        d="M19.7 7.3C19.3 6.9 18.7 6.9 18.3 7.3L10.8 14.8L7.7 11.7C7.3 11.3 6.7 11.3 6.3 11.7C5.9 12.1 5.9 12.7 6.3 13.1L10.1 16.9C10.3 17.1 10.5 17.2 10.8 17.2C11.1 17.2 11.3 17.1 11.5 16.9L19.7 8.7C20.1 8.3 20.1 7.7 19.7 7.3Z"
                      />
                    </Svg>
                  )}
                </View>
              )}
              <Text style={q2.text}>{tr(label)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MapRadius({ value, change }: { value?: string; change: (next: string) => void }) {
  const [width, setWidth] = useState(0);
  const km = Number(value) || 0;
  const label = km ? tr('{value} km', { value: km }) : tr('Any distance');
  // Keep the value label over the thumb, inside the track.
  const left = Math.max(0, Math.min(width - 90, (km / 50) * width - 45));
  return (
    <View style={q2.group}>
      <Text accessibilityRole="header" style={q2.title}>{tr('Distance')}</Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Text style={[q2.small, q2.valueLabel, { left }]} numberOfLines={1}>
          {label}
        </Text>
        {/* The slider cannot size its track, so a 6px track is drawn behind it. */}
        <View pointerEvents="none" style={q2.track}>
          <View style={[q2.trackFill, { width: `${(km / 50) * 100}%` }]} />
        </View>
        <Slider
          accessibilityLabel={tr('Distance in kilometres')}
          accessibilityValue={{ min: 0, max: 50, now: km, text: label }}
          minimumValue={0}
          maximumValue={50}
          step={1}
          value={km}
          onValueChange={(next) => change(next ? String(Math.round(next)) : '')}
          minimumTrackTintColor="transparent"
          maximumTrackTintColor="transparent"
          thumbTintColor="#0186A8"
          style={{ width: '100%', height: 44, marginTop: 18 }}
        />
        <View style={q2.ends}>
          <Text style={q2.small}>{tr('{value} km', { value: 1 })}</Text>
          <Text style={q2.small}>{tr('{value} km', { value: 50 })}</Text>
        </View>
      </View>
    </View>
  );
}

export function FilterPanel({
  events = false,
  organizer = false,
  onClose,
}: {
  events?: boolean;
  organizer?: boolean;
  onClose: () => void;
}) {
  const { c, data } = useLiveData();
  const [draft, setDraft] = useState<Values>(() => ({ ...c.values }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const keys = organizer ? organizerFilterKeys : events ? eventFilterKeys : mapFilterKeys;
  const set = (key: string, next: string) => {
    setError('');
    setDraft((prev) => ({ ...prev, [key]: next }));
  };
  const needsOrigin = !organizer && !!(events ? draft.eventRadius || draft.eventSort === 'distance' : draft.mapRadius);
  const map = !events && !organizer;
  const reset = () =>
    setDraft((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, ''])) }));
  // Map only: how many results the draft would show. Without a location yet, distance is left out.
  const preview = { ...c.values, ...draft };
  if (map && preview.mapRadius && !parseReportCoordinates(preview.mapOrigin || '')) preview.mapRadius = '';
  const count = map ? visibleMapItems(data, preview).length : 0;
  async function apply(dismiss: (after?: () => void) => void) {
    if (busy) return;
    setBusy(true);
    try {
      const point = needsOrigin && !draft.mapOrigin ? await currentMapLocation() : draft.mapOrigin;
      if (!active.current) return;
      dismiss(() => {
        if (point) c.setValue('mapOrigin', point);
        for (const key of keys) c.setValue(key, draft[key] || '');
        if (!events && !organizer) c.setValue('listStatus', '');
      });
    } catch (e) {
      if (active.current) {
        setBusy(false);
        setError(e instanceof Error ? e.message : 'Could not get your location.');
      }
    }
  }
  return (
    <SlidingSheet
      backdropLabel={tr('Close without applying')}
      id={organizer ? '564:500' : events ? '258:516' : '292:3312'}
      title={events || organizer ? tr('Event filters') : tr('Map filters')}
      edge={events || organizer ? 'top' : 'bottom'}
      onClose={onClose}
      headerAction={
        map
          ? undefined
          : () => (
              <Pressable accessibilityRole="button" onPress={reset} style={s.reset}>
                <Text style={s.link}>{tr('Reset')}</Text>
              </Pressable>
            )
      }
      footer={(dismiss) =>
        map ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={reset}
              style={({ pressed }) => [q2.reset, pressed && q2.pressed]}
            >
              <Text style={q2.resetText}>{tr('Reset')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => void apply(dismiss)}
              style={({ pressed }) => [q2.apply, (pressed || busy) && q2.applyPressed]}
            >
              <Text style={q2.applyText} numberOfLines={1}>
                {busy ? tr('Locating…') : tr('Apply (Show {count} results)', { count })}
              </Text>
            </Pressable>
          </>
        ) : (
        <>
          <Pressable accessibilityRole="button" onPress={() => dismiss()} style={s.secondary}>
            <Text style={s.link}>{tr('Cancel')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void apply(dismiss)}
            style={[s.primary, busy && { opacity: 0.65 }]}
          >
            <Text style={[s.chipText, s.white]}>
              {busy ? tr('Locating…') : tr('Apply')}
            </Text>
          </Pressable>
        </>
        )
      }
    >
      {() =>
        organizer ? (
          <>
            <Options
              title={tr('Status')}
              options={[
                ['upcoming', 'Upcoming'],
                ['ongoing', 'Ongoing'],
                ['ended', 'Ended'],
              ]}
              value={draft.organizerStatus}
              change={(v) => set('organizerStatus', v)}
            />
            <Options
              title={tr('Date')}
              options={[
                ['today', 'Today'],
                ['week', 'This week'],
                ['month', 'This month'],
              ]}
              value={draft.organizerDate}
              change={(v) => set('organizerDate', v)}
            />
            <Options
              title={tr('Sort by')}
              options={[
                ['', 'Latest'],
                ['soonest', 'Soonest'],
                ['volunteers', 'Most volunteers'],
              ]}
              value={draft.organizerSort}
              change={(v) => set('organizerSort', v)}
            />
          </>
        ) : events ? (
          <>
            <Options
              title={tr('Category')}
              options={['Cleanup', 'Education', 'Rescues', 'Conservation']}
              value={draft.eventCategory}
              change={(v) => set('eventCategory', v)}
            />
            <Options
              title={tr('Date')}
              options={['Today', 'Weekend', 'This month']}
              value={draft.eventPeriod}
              change={(v) => set('eventPeriod', v)}
            />
            <Radius value={draft.eventRadius} change={(v) => set('eventRadius', v)} />
            <Options
              title={tr('Difficulty')}
              options={['Easy', 'Moderate', 'Advanced']}
              value={draft.eventDifficulty}
              change={(v) => set('eventDifficulty', v)}
            />
            <Options
              title={tr('Sort by')}
              options={[
                ['', 'Soonest'],
                ['distance', 'Nearest to me'],
              ]}
              value={draft.eventSort}
              change={(v) => set('eventSort', v)}
            />
            {!!error && (
              <Text accessibilityLiveRegion="polite" style={s.error}>
                {tr(error)}
              </Text>
            )}
          </>
        ) : (
          <>
            <MapChoice
              title={tr('Categories')}
              options={[
                ['Plastic', 'Plastic pollution'],
                ['Oil', 'Oil spill'],
                ['Industrial', 'Industrial waste'],
                ['Event', 'Cleanup event'],
                ['wildlife', 'Marine wildlife'],
                ['Recycling', 'Recycling'],
              ]}
              value={draft.mapCategories}
              change={(v) => set('mapCategories', v)}
            />
            <MapChoice
              title={tr('Severity level')}
              strong
              options={[
                ['Urgent', 'Urgent'],
                ['Moderate', 'Moderate'],
                ['Low', 'Low'],
              ]}
              value={draft.mapSeverity}
              change={(v) => set('mapSeverity', v)}
            />
            <MapRows
              title={tr('Status')}
              options={[
                ['submitted', 'Newly reported'],
                ['reviewing', 'In review'],
                ['resolved', 'Cleaned up'],
                ['planned', 'Event planned'],
              ]}
              value={draft.mapStatus}
              change={(v) => set('mapStatus', v)}
            />
            <MapRadius value={draft.mapRadius} change={(v) => set('mapRadius', v)} />
            <MapRows
              title={tr('Date')}
              round
              options={[
                ['7', 'Last 7 days'],
                ['1', 'Last 24 hours'],
                ['30', 'Last 30 days'],
                ['', 'All dates'],
              ]}
              value={draft.mapDays}
              change={(v) => set('mapDays', v)}
            />
            {!!error && (
              <Text accessibilityLiveRegion="polite" style={s.error}>
                {tr(error)}
              </Text>
            )}
          </>
        )
      }
    </SlidingSheet>
  );
}

// Map legend, measured from Figma Q - 7 (292:3829). Every row matches a pin or a
// category the map can really show (see mapPin and mapItems in mapResults.ts).
const pinStates = [
  ['Reported', 'A new issue has been submitted.', pinArtwork.reported, '#fef2f2'],
  ['Event planned', 'A scheduled community event.', pinArtwork.event, '#fefce8'],
  ['Cleaned up', 'The issue has been marked resolved.', pinArtwork.cleaned, '#f0fdf4'],
  ['Research observation', 'A published coastal survey or wildlife record.', pinArtwork.observation, '#eff6ff'],
] as const;
const categories = [
  ['Beach litter & ghost nets', 'Plastic waste, domestic trash and abandoned fishing nets.', require('../../../assets/figma/mobile/4dd5e.svg')],
  ['Oil spills & chemicals', 'Fuel leaks and hazardous water pollution.', require('../../../assets/figma/mobile/94134.svg')],
  ['Marine wildlife rescue', 'Stranded or injured marine animals.', require('../../../assets/figma/mobile/28087.svg'), require('../../../assets/figma/mobile/2555a.svg')],
  ['Cleanup events', 'Community cleanups and beach restoration.', require('../../../assets/figma/mobile/e8ab9.svg')],
] as const;
function Pin({ source }: { source: number }) {
  return (
    <View style={q7.pin}>
      <Image source={source} contentFit="contain" style={{ width: 20, height: 28 }} />
    </View>
  );
}
export function MapLegend({ onClose }: { onClose: () => void }) {
  return (
    <SlidingSheet title={tr('Map legend')} id="292:3829" edge="bottom" onClose={onClose}>
      {() => (
        <>
          <View testID="383:3414" style={q7.group}>
            <Text accessibilityRole="header" style={q7.title}>{tr('Status')}</Text>
            <View style={q7.panel}>
              {pinStates.map(([name, description, pin, tint]) => (
                <View key={name} style={[q7.state, { backgroundColor: tint }]}>
                  <Pin source={pin} />
                  <View style={q7.copy}>
                    <Text style={q7.name}>{tr(name)}</Text>
                    <Text style={q7.text}>{tr(description)}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
          <View testID="1417:972" style={q7.group}>
            <Text accessibilityRole="header" style={q7.title}>{tr('Report categories')}</Text>
            {categories.map(([name, description, circle, glyph]) => (
              <View key={name} style={q7.category}>
                <View style={q7.circle}>
                  <Image source={circle} contentFit="contain" style={StyleSheet.absoluteFill} />
                  {glyph && <Image source={glyph} contentFit="contain" style={{ width: 21.957, height: 21.957 }} />}
                </View>
                <View style={q7.copy}>
                  <Text style={q7.name}>{tr(name)}</Text>
                  <Text style={q7.text}>{tr(description)}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </SlidingSheet>
  );
}
const s = StyleSheet.create({
  group: { gap: 5 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', gap: 8, paddingRight: 4 },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 23, color: '#102532' },
  chip: {
    borderRadius: 19,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: '#f0f2f4',
  },
  active: { backgroundColor: '#43c4d6' },
  chipText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, lineHeight: 20, color: '#365362' },
  white: { color: '#fff' },
  primary: {
    minHeight: 44,
    paddingHorizontal: 18,
    backgroundColor: '#43c4d6',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  secondary: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#0b86a3',
    borderRadius: 11,
  },
  reset: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
  link: { fontSize: 16, fontFamily: 'AfacadFlux_600SemiBold', color: '#0b86a3' },
  error: { fontSize: 14, color: '#a53731' },
});

// Map legend only, measured from Figma Q - 7 (292:3829).
const q7 = StyleSheet.create({
  group: { gap: 12 },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 19, lineHeight: 22.8, color: '#2B2B2B' },
  // Severity card: 0.4px border, radius 16, rows inset 13 and 10 apart.
  panel: {
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 0.4,
    borderColor: 'rgba(0,0,0,0.2)',
    backgroundColor: '#FFFDFD',
  },
  state: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12 },
  pin: { width: 24, alignItems: 'center' },
  copy: { flex: 1, gap: 2 },
  name: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 22.8, color: '#2B2B2B' },
  // Figma sets 15/15; 18 keeps Vietnamese marks from clipping.
  text: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 18, color: '#2B2B2B' },
  // Category cards: 82 tall, 43px icon 13 from the edge, copy 16 after it.
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 82,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 0.4,
    borderColor: 'rgba(0,0,0,0.2)',
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  circle: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center' },
});

// Map filters only, measured from Figma Q - 2 (292:3312).
const q2 = StyleSheet.create({
  // The shared sheet adds 14 between groups; 14 more makes 28. Titles sit 10 above their options.
  group: { gap: 10, marginBottom: 14 },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 19, lineHeight: 22.8, color: '#2B2B2B' },
  text: {
    flexShrink: 1,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 14,
    lineHeight: 22.8,
    color: '#2B2B2B',
  },
  small: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 16, color: '#2B2B2B' },
  // Row gap 10 is more than the two 4px hit slops, so targets never overlap.
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 10 },
  // 6 + 22.8 line + 6 + borders ≈ 37 tall; hitSlop 4 above and below makes 45.
  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    backgroundColor: '#fff',
  },
  pressed: { opacity: 0.75 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    backgroundColor: '#fff',
  },
  strong: { borderColor: 'rgba(0,0,0,0.6)' },
  dotOn: { borderColor: 'rgba(0,0,0,0.6)', backgroundColor: '#0186A8' },
  row: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 11 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    backgroundColor: '#fff',
  },
  boxOn: { borderColor: 'rgba(0,0,0,0.6)', backgroundColor: '#0186A8' },
  radio: {
    width: 21,
    height: 21,
    marginHorizontal: 1.5,
    borderRadius: 10.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  radioDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#0186A8' },
  valueLabel: { position: 'absolute', top: 0, width: 90, textAlign: 'center' },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  // Centred on the 44px slider that starts 18 below the value label.
  track: {
    position: 'absolute',
    top: 18 + 22 - 3,
    left: 0,
    right: 0,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: '#BDE7F0',
  },
  trackFill: { height: 6, backgroundColor: '#0186A8' },
  reset: {
    flex: 122,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0186A8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  resetText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 14, color: '#0186A8' },
  apply: {
    flex: 179,
    height: 44,
    marginLeft: 9, // sheet footer gap is 10; Figma has 19
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43C4D6',
  },
  applyPressed: { backgroundColor: '#36AEBF' },
  applyText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 14, color: '#fff' },
});
