import { tr } from '../../i18n/messages';
import { useEffect, useRef, useState } from 'react';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SlidingSheet } from './SlidingSheet';
import { eventFilterKeys, mapFilterKeys, organizerFilterKeys } from './eventFilters';
import { formatCoordinates } from './reportLocation';
import { useLiveData } from './live';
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

export function FilterPanel({
  events = false,
  organizer = false,
  onClose,
}: {
  events?: boolean;
  organizer?: boolean;
  onClose: () => void;
}) {
  const { c } = useLiveData();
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
      headerAction={() => (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            setDraft((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, ''])) }))
          }
          style={s.reset}
        >
          <Text style={s.link}>{tr('Reset')}</Text>
        </Pressable>
      )}
      footer={(dismiss) => (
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
      )}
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
            <Options
              title={tr('Categories')}
              multi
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
            <Options
              title={tr('Severity level')}
              multi
              options={['Urgent', 'Moderate', 'Low']}
              value={draft.mapSeverity}
              change={(v) => set('mapSeverity', v)}
            />
            <Options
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
            <Radius value={draft.mapRadius} change={(v) => set('mapRadius', v)} />
            <Options
              title={tr('Date')}
              options={[
                ['1', 'Last 24 hours'],
                ['7', 'Last 7 days'],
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

const legend = [
  ['Research observation', 'A published coastal survey or wildlife record.', require('../../../assets/map-pins/observation.png')],
  ['Reported', 'A new issue has been submitted.', require('../../../assets/figma/mobile/f0e2b.svg')],
  ['Event planned', 'A scheduled community event.', require('../../../assets/figma/mobile/430b8.svg')],
  [
    'Cleaned up',
    'The issue has been marked resolved.',
    require('../../../assets/figma/mobile/1a06a.svg'),
  ],
] as const;
const categories = [
  [
    'Beach litter & ghost nets',
    'Plastic waste, domestic trash and abandoned fishing nets.',
    require('../../../assets/figma/mobile/4dd5e.svg'),
  ],
  [
    'Oil spills & chemicals',
    'Fuel leaks and hazardous water pollution.',
    require('../../../assets/figma/mobile/94134.svg'),
  ],
  [
    'Coral & seagrass',
    'Reef damage and affected marine plants.',
    require('../../../assets/figma/mobile/7e21b.svg'),
  ],
  [
    'Marine wildlife rescue',
    'Stranded or injured marine animals.',
    require('../../../assets/figma/mobile/2555a.svg'),
  ],
  [
    'Cleanup events',
    'Community cleanups and beach restoration.',
    require('../../../assets/figma/mobile/e8ab9.svg'),
  ],
] as const;
export function MapLegend({ onClose }: { onClose: () => void }) {
  return (
    <SlidingSheet title={tr('Map legend')} id="292:3829" edge="bottom" onClose={onClose}>
      {() =>
        [
          ['Status', legend],
          ['Report categories', categories],
        ].map(([title, items]) => (
          <View key={String(title)} style={s.group}>
            <Text style={s.label}>{tr(String(title))}</Text>
            {(items as typeof legend | typeof categories).map(([name, description, art]) => (
              <View key={name} style={s.legendRow}>
                <Image source={art} contentFit="contain" style={{ width: 32, height: 32 }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.chipText}>{tr(name)}</Text>
                  <Text style={s.description}>{tr(description)}</Text>
                </View>
              </View>
            ))}
          </View>
        ))
      }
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
  description: { fontSize: 15, lineHeight: 20, color: '#415967', fontFamily: 'AfacadFlux_400Regular' },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#dae5e8',
    borderRadius: 12,
    padding: 10,
  },
});
