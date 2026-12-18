// Q-36 admin overview: live figures from GET /api/impact/admin-overview, drawn into the
// Figma layout by screens/Q36Screen.tsx. Each export fills one Figma node's box.
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, Text, View, useWindowDimensions, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { tr, trCount, uiLocale } from '../../i18n/messages';
import { useLiveData } from './live';
import OceanMap from './OceanMap';
import type { Place } from './mapViewTypes';
import { noticeTime } from './ReportLists';
import { states } from './ReportStatus';
import { weightText } from './impactMeasurements';
import { axisTicks, percentChange, type AdminActivity, type AdminPin, type AdminSeverity, type AdminTrend } from './adminOverviewData';

const ink = '#222222e6';
const muted = '#222222b3';
const accent = '#0186a8';

function useScale() {
  return Math.min(useWindowDimensions().width, 600) / 393;
}

/** Figma text at its design size, scaled with the frame. */
export function T({
  size,
  bold = false,
  color = ink,
  align,
  lines,
  children,
}: {
  size: number;
  bold?: boolean;
  color?: string;
  align?: TextStyle['textAlign'];
  lines?: number;
  children: ReactNode;
}) {
  const scale = useScale();
  return (
    <Text
      maxFontSizeMultiplier={1.2}
      numberOfLines={lines}
      style={{
        fontFamily: bold ? 'AfacadFlux_700Bold' : 'AfacadFlux_400Regular',
        fontSize: size * scale,
        lineHeight: Math.round(size * 1.2 * scale),
        color,
        textAlign: align,
      }}
    >
      {children}
    </Text>
  );
}

function changeText(change: number | null) {
  if (change === null) return '';
  return (change >= 0 ? '↑ ' : '↓ ') + Math.abs(change).toLocaleString(uiLocale(), { maximumFractionDigits: 1 }) + '%';
}

/** One headline figure: the big value and its coloured lead-in plus caption. */
export function Figure({ kind, part }: { kind: 'reports' | 'urgent' | 'events' | 'waste'; part: 'value' | 'caption' }) {
  const { data } = useLiveData();
  const o = data.adminOverview;
  if (!o) return part === 'value' ? <T size={28} bold color="#222">—</T> : null;
  let value = '';
  let lead = '';
  let leadColor = accent;
  let caption = '';
  if (kind === 'reports') {
    value = o.reports.today.toLocaleString(uiLocale());
    const change = percentChange(o.reports.today, o.reports.yesterday);
    lead = changeText(change);
    leadColor = change !== null && change < 0 ? '#a74a45' : '#188b72';
    caption = change === null ? trCount(o.reports.yesterday, '{count} yesterday', '{count} yesterday') : tr('vs. yesterday');
  } else if (kind === 'urgent') {
    value = String(o.urgent.open).padStart(2, '0');
    lead = String(o.urgent.pending);
    leadColor = '#d32f2f';
    caption = tr('pending review');
  } else if (kind === 'events') {
    value = o.events.active.toLocaleString(uiLocale());
    lead = o.events.volunteers.toLocaleString(uiLocale());
    leadColor = '#c98a12';
    caption = trCount(o.events.volunteers, 'active volunteer', 'active volunteers');
  } else {
    const kg = o.waste.monthKg;
    value = kg >= 1000 ? weightText(Math.round(kg / 100) / 10) + ' t' : weightText(kg) + ' kg';
    lead = changeText(percentChange(kg, o.waste.previousKg));
    caption = tr('this month');
  }
  if (part === 'value') return <T size={28} bold color="#222" lines={1}>{value}</T>;
  return (
    <T size={12} color={muted} lines={1}>
      {!!lead && <T size={12} bold color={leadColor}>{lead + ' '}</T>}
      {caption}
    </T>
  );
}

const severityStyle: Record<AdminSeverity, { bar: string; badge: string; text: string; pin: Place['pin'] }> = {
  Critical: { bar: '#a74a45', badge: '#fef2f2', text: '#a74a45', pin: 'urgent' },
  High: { bar: '#df8a30', badge: '#fff7ed', text: '#df8a30', pin: 'urgent' },
  Moderate: { bar: '#fd7b59', badge: '#fff3ef', text: '#c4502f', pin: 'moderate' },
  Low: { bar: '#fec968', badge: '#fff9eb', text: '#9a6a0c', pin: 'low' },
};

function pinPlaces(pins: AdminPin[]): Place[] {
  return pins.map((p) => {
    const cleaned = p.status === 'resolved';
    const look = p.severity ? severityStyle[p.severity] : undefined;
    return {
      id: p.id,
      title: [p.title, p.place].filter(Boolean).join(' · '),
      coordinate: { latitude: p.latitude, longitude: p.longitude },
      pin: cleaned ? 'cleaned' : look?.pin ?? 'reported',
      color: cleaned ? '#178b72' : p.severity === 'High' || p.severity === 'Critical' ? '#a74a45' : look?.bar ?? accent,
    };
  });
}

/** Square map button: white, rounded, with a line icon (expand or close). */
function MapButton({ icon, label, onPress }: { icon: 'expand' | 'close'; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: pressed ? '#edfbff' : '#ffffff',
        borderWidth: 0.5,
        borderColor: '#00000033',
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path
          d={icon === 'expand' ? 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7' : 'M6 6l12 12M18 6L6 18'}
          stroke="#2f4c59"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

/** The tapped pin: what was reported, where, how severe; a second tap opens the report (692:816). */
function PinSummary({ pin, onOpen, onClose }: { pin: AdminPin; onOpen: () => void; onClose: () => void }) {
  const cleaned = pin.status === 'resolved';
  const look = pin.severity ? severityStyle[pin.severity] : undefined;
  const state = states[pin.status as keyof typeof states];
  const kind = tr(categoryLabel[pin.category] ?? pin.category);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        borderWidth: 0.5,
        borderColor: '#00000033',
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Open report') + ': ' + pin.title}
        accessibilityHint={tr('Opens the report details.')}
        onPress={onOpen}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', padding: 10, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ width: 5, borderRadius: 3, backgroundColor: cleaned ? '#178b72' : look?.bar ?? accent }} />
        <View style={{ flex: 1, marginLeft: 10, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 15, color: ink }}>{pin.title}</Text>
          <Text numberOfLines={1} style={{ fontFamily: 'AfacadFlux_400Regular', fontSize: 12, color: muted }}>
            {[pin.place, kind, noticeTime(pin.created_at)].filter(Boolean).join(' · ')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
            {pin.severity && (
              <View style={{ backgroundColor: look?.badge, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 1 }}>
                <Text style={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 10, color: look?.text }}>{tr(pin.severity).toUpperCase()}</Text>
              </View>
            )}
            {state && (
              <View style={{ backgroundColor: state.tint, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 1 }}>
                <Text style={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 10, color: state.ink }}>{tr(state.label)}</Text>
              </View>
            )}
            <View style={{ flex: 1 }} />
            <Text style={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 12, color: accent }}>{tr('View details →')}</Text>
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Close')}
        onPress={onClose}
        hitSlop={8}
        style={{ alignSelf: 'flex-start', padding: 8 }}
      >
        <Svg width={14} height={14} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" stroke="#22222299" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

/**
 * The map itself, inline or full screen. Panning and pinching move the map, not the page:
 * Leaflet takes touches on the web (touch-action: none) and react-native-maps asks its
 * Android parent not to intercept them; iOS map gestures win inside a scroll view.
 */
function IncidentMapView({ onExpand, onLeave }: { onExpand?: () => void; onLeave?: () => void }) {
  const { c, data } = useLiveData();
  const o = data.adminOverview;
  const pins = o?.pins ?? [];
  const places = pinPlaces(pins);
  const [picked, setPicked] = useState<string | null>(null);
  const pin = pins.find((p) => p.id === picked);
  const open = (id: string) => {
    onLeave?.();
    c.setValue('reportId', id);
    c.go('692:816');
  };
  return (
    <View style={{ flex: 1 }}>
      {/* A new place shows a fresh map framed on that place. */}
      <OceanMap
        key={o?.region?.id ?? 'all'}
        places={places}
        bounds={o?.region?.bounds ?? vietnamBounds}
        interactiveControls
        onSelect={setPicked}
      />
      {o && !places.length && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 10, alignItems: 'center' }}>
          <View style={{ backgroundColor: '#ffffffe6', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
            <T size={12} color={muted}>{tr('No reports with a map location yet.')}</T>
          </View>
        </View>
      )}
      {onExpand && (
        <View style={{ position: 'absolute', top: 10, right: 10 }}>
          <MapButton icon="expand" label={tr('Expand map')} onPress={onExpand} />
        </View>
      )}
      {pin && (
        <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10 }}>
          <PinSummary pin={pin} onOpen={() => open(pin.id)} onClose={() => setPicked(null)} />
        </View>
      )}
    </View>
  );
}

/** All of mainland Vietnam, for the "All Vietnam" choice before any pins load. */
const vietnamBounds: [[number, number], [number, number]] = [[8.4, 102.1], [23.4, 109.5]];

/** Incident map (Figma 737:987), with a button that opens it full screen. */
export function IncidentMap() {
  const { data } = useLiveData();
  const insets = useSafeAreaInsets();
  const [full, setFull] = useState(false);
  const region = data.adminOverview?.region;
  return (
    <View style={{ flex: 1 }}>
      {!full && <IncidentMapView onExpand={() => setFull(true)} />}
      <Modal
        visible={full}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => setFull(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#ffffff', paddingTop: insets.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 20, color: ink }}>{tr('Incident Map')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: 'AfacadFlux_400Regular', fontSize: 13, color: muted }}>
                {region ? region.name : tr('All Vietnam')}
              </Text>
            </View>
            <MapButton icon="close" label={tr('Close map')} onPress={() => setFull(false)} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12, borderRadius: 12, overflow: 'hidden', borderWidth: 0.5, borderColor: '#00000033' }}>
            {full && <IncidentMapView onLeave={() => setFull(false)} />}
          </View>
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 12 + insets.bottom }}>
            <MapLegend />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const legendDots = {
  urgent: require('../../../assets/figma/mobile/q36-legend-urgent.svg'),
  moderate: require('../../../assets/figma/mobile/q36-legend-moderate.svg'),
  low: require('../../../assets/figma/mobile/q36-legend-low.svg'),
  cleaned: require('../../../assets/figma/mobile/q36-legend-cleaned.svg'),
};

/** Map legend. Figma shows Moderate, Low and Cleaned Up; urgent pins need their own entry. */
export function MapLegend() {
  const scale = useScale();
  const items: [keyof typeof legendDots, string][] = [
    ['urgent', tr('Urgent')],
    ['moderate', tr('Moderate')],
    ['low', tr('Low')],
    ['cleaned', tr('Cleaned Up')],
  ];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 * scale }}>
      {items.map(([key, label]) => (
        <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 * scale }}>
          <Image source={legendDots[key]} accessible={false} style={{ width: 10.9 * scale, height: 11 * scale }} />
          <T size={10} color="#2b2b2b">{label}</T>
        </View>
      ))}
    </View>
  );
}

export function QueueCount() {
  const { data } = useLiveData();
  const pending = data.adminOverview?.queue.pending ?? 0;
  return <T size={12} bold color="#a74a45" align="right" lines={1}>{tr('{count} Pending', { count: pending })}</T>;
}

const categoryLabel: Record<string, string> = { pollution: 'Pollution', animal: 'Wildlife', recycle: 'Recycling' };

/** One urgent report in the review queue (Figma Item1 / Item2). */
export function QueueItem({ index }: { index: 0 | 1 }) {
  const { c, data } = useLiveData();
  const scale = useScale();
  const item = data.adminOverview?.queue.items[index];
  if (!item) {
    return index === 0 && data.adminOverview ? (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <T size={13} color={muted}>{tr('No urgent reports are waiting for review.')}</T>
      </View>
    ) : null;
  }
  const look = severityStyle[item.severity];
  const kind = [tr(categoryLabel[item.category] ?? item.category), ...item.waste.map((w) => tr(w))].join(' · ');
  const open = () => {
    c.setValue('reportId', item.id);
    c.go('692:816');
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('Review') + ': ' + item.title}
      onPress={open}
      style={{ flex: 1, flexDirection: 'row', paddingTop: 5 * scale }}
    >
      <View style={{ width: 6 * scale, height: 79 * scale, borderRadius: 3 * scale, backgroundColor: look.bar, marginTop: 5 * scale }} />
      <View style={{ flex: 1, marginLeft: 14 * scale }}>
        <T size={16} bold lines={1}>{item.title}</T>
        <View style={{ height: 6 * scale }} />
        <T size={13} color={muted} lines={1}>{[item.code, item.place].filter(Boolean).join(' · ')}</T>
        <T size={13} color={muted} lines={1}>{kind}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 9 * scale }}>
          <View style={{ backgroundColor: look.badge, borderRadius: 5 * scale, paddingHorizontal: 7 * scale, height: 16 * scale, justifyContent: 'center' }}>
            <T size={10} bold color={look.text}>{tr(item.severity).toUpperCase()}</T>
          </View>
          <View style={{ width: 9 * scale }} />
          <T size={11} color={muted}>{noticeTime(item.created_at)}</T>
          <View style={{ flex: 1 }} />
          <T size={12} bold color={accent}>{tr('Review →')}</T>
        </View>
      </View>
    </Pressable>
  );
}

/** Week / Month switch (Figma 737:1077). */
export function RangeSwitch({ range, onChange }: { range: 'week' | 'month'; onChange: (r: 'week' | 'month') => void }) {
  const scale = useScale();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#edfbff',
        borderColor: '#0186a81a',
        borderWidth: 0.5,
        borderRadius: 6 * scale,
        padding: 2 * scale,
      }}
    >
      {(['week', 'month'] as const).map((r) => (
        <Pressable
          key={r}
          accessibilityRole="tab"
          accessibilityState={{ selected: range === r }}
          onPress={() => onChange(r)}
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 6 * scale,
            backgroundColor: range === r ? '#ffffff' : 'transparent',
            borderWidth: range === r ? 0.5 : 0,
            borderColor: '#0186a81a',
          }}
        >
          <T size={12} bold={range === r} color={accent}>{tr(r === 'week' ? 'Week' : 'Month')}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function useTrendRange() {
  return useState<'week' | 'month'>('week');
}

export function TrendTotal({ trend }: { trend?: AdminTrend }) {
  const scale = useScale();
  if (!trend) return <T size={24} bold>—</T>;
  const change = percentChange(trend.total, trend.previous);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 9 * scale }}>
      <T size={24} bold>{trend.total.toLocaleString(uiLocale())}</T>
      {change !== null && <T size={12} bold color={change < 0 ? '#a74a45' : accent}>{changeText(change)}</T>}
    </View>
  );
}

/** Report volume line + area chart. Geometry follows Figma 737:1043 (330 × 131). */
export function TrendChart({ trend, range }: { trend?: AdminTrend; range: 'week' | 'month' }) {
  const scale = useScale();
  const [picked, setPicked] = useState<number | null>(null);
  const days = trend?.days ?? [];
  const ticks = axisTicks(Math.max(0, ...days.map((d) => d.count)));
  const top = ticks[3];
  // Plot area in the 330 × 131 design box: x 27–323, value 0 at y 112, top tick at y 8.
  const x = (i: number) => 27 + (days.length > 1 ? (i * 296) / (days.length - 1) : 148);
  const y = (v: number) => 112 - (v / top) * 104;
  const line = days.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d.count).toFixed(1)).join(' ');
  const area = days.length ? `${line} L${x(days.length - 1).toFixed(1)} 112 L${x(0).toFixed(1)} 112 Z` : '';
  const label = (date: string) =>
    new Date(date + 'T12:00:00Z').toLocaleDateString(uiLocale(), range === 'week' ? { weekday: 'short' } : { day: 'numeric', month: 'numeric' });
  const shown = range === 'week' ? days.map((_, i) => i) : [0, 6, 12, 18, 24, 29].filter((i) => i < days.length);
  const summary = tr('Report volume over time') + ': ' + days.map((d) => label(d.date) + ' ' + d.count).join(', ');
  const tip = picked !== null ? days[picked] : undefined;
  return (
    <View accessible accessibilityLabel={summary} style={{ flex: 1 }}>
      <Svg width="100%" height="100%" viewBox="0 0 330 131">
        {ticks.map((t) => (
          <Line key={t} x1={27} x2={323} y1={y(t)} y2={y(t)} stroke="#000" strokeOpacity={0.08} strokeWidth={0.5} />
        ))}
        {!!area && <Path d={area} fill="#a5e0f2" fillOpacity={0.4} />}
        {!!line && <Path d={line} stroke={accent} strokeWidth={1.5} fill="none" strokeLinejoin="round" />}
        {range === 'week' &&
          days.map((d, i) => (
            <Circle key={d.date} cx={x(i)} cy={y(d.count)} r={2.5} fill="#fff" stroke={accent} strokeWidth={1} />
          ))}
        {tip && picked !== null && (
          <Circle cx={x(picked)} cy={y(tip.count)} r={4} fill={accent} stroke="#fff" strokeWidth={2} />
        )}
      </Svg>
      {/* Axis labels as text so they use the app font and scale like the rest of the frame. */}
      {ticks.map((t) => (
        <View key={t} pointerEvents="none" style={{ position: 'absolute', left: 0, width: 24 * scale, top: (y(t) - 7) * scale }}>
          <T size={11} color="#222222a6">{t.toLocaleString(uiLocale())}</T>
        </View>
      ))}
      {shown.map((i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', top: 116 * scale, left: (x(i) - 20) * scale, width: 40 * scale }}>
          <T size={11} color="#222222a6" align="center" lines={1}>{label(days[i].date)}</T>
        </View>
      ))}
      {/* Tap a day to read its exact count. */}
      <View style={{ position: 'absolute', left: 27 * scale, right: 7 * scale, top: 0, bottom: 19 * scale, flexDirection: 'row' }}>
        {days.map((d, i) => (
          <Pressable
            key={d.date}
            accessibilityLabel={label(d.date) + ': ' + trCount(d.count, '{count} report', '{count} reports')}
            onPress={() => setPicked(picked === i ? null : i)}
            style={{ flex: 1 }}
          />
        ))}
      </View>
      {tip && picked !== null && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: Math.max(0, y(tip.count) - 30) * scale,
            left: Math.min(Math.max(0, x(picked) - 45), 240) * scale,
            width: 90 * scale,
            backgroundColor: '#ffffff',
            borderColor: '#0186a840',
            borderWidth: 0.5,
            borderRadius: 6 * scale,
            paddingVertical: 2 * scale,
          }}
        >
          <T size={11} align="center">{label(tip.date) + ' · ' + tip.count.toLocaleString(uiLocale())}</T>
        </View>
      )}
    </View>
  );
}

const activityIcons = {
  done: require('../../../assets/figma/mobile/q36-activity-done.svg'),
  report: require('../../../assets/figma/mobile/q36-activity-report.svg'),
};

function activityText(a: AdminActivity): [string, string] {
  if (a.kind === 'recap') {
    const where = a.place ? tr('at {place}.', { place: a.place }) : '';
    const kg = a.kg ? tr('{kg} kg of waste collected.', { kg: weightText(a.kg) }) : '';
    return [tr('Cleanup completed'), [where, kg].filter(Boolean).join(' ')];
  }
  if (a.kind === 'report') {
    return [tr('New report'), a.place ? tr('submitted near {place}.', { place: a.place }) : tr('submitted.')];
  }
  return [trCount(a.count, '{count} volunteer', '{count} volunteers'), tr('registered for {title}.', { title: a.title })];
}

/** One Recent Activity row (Figma 737:1029 / 737:1022 / 737:1015). */
export function ActivityRow({ index }: { index: 0 | 1 | 2 }) {
  const { data } = useLiveData();
  const scale = useScale();
  const a = data.adminOverview?.activity[index];
  if (!a) {
    return index === 0 && data.adminOverview ? (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <T size={13} color={muted}>{tr('No recent activity yet.')}</T>
      </View>
    ) : null;
  }
  const [lead, rest] = activityText(a);
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
      <Image
        source={a.kind === 'recap' ? activityIcons.done : activityIcons.report}
        accessible={false}
        style={{ width: 45 * scale, height: 45 * scale }}
      />
      <View style={{ flex: 1, marginLeft: 18 * scale }}>
        <T size={14} lines={2}>
          <T size={14} bold>{lead}</T>
          {rest ? ' ' + rest : ''}
        </T>
        <T size={12} color={muted}>{noticeTime(a.at)}</T>
      </View>
    </View>
  );
}
