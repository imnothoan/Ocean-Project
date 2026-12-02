import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import type { ImpactMetric } from '../../lib/supabase';
import { FlowSection, useLiveData } from './live';
import {
  latestMeasuredRecaps,
  monthlyTrends,
  periods,
  wasteBreakdown,
  weightText,
  type TrendPeriod,
} from './impactMeasurements';

function Option({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.option, selected && s.active]}
    >
      <Text style={[s.optionText, selected && s.white]}>{label}</Text>
    </Pressable>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.body}>{label}</Text>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}

export function Trends() {
  const { data, loading } = useLiveData();
  const [period, setPeriod] = useState<TrendPeriod>('1Y');
  const [series, setSeries] = useState<'reports' | 'kg'>('reports');
  const [picked, setPicked] = useState<number | null>(null);
  const [details, setDetails] = useState(false);
  const bins = monthlyTrends(data.metrics, data.sharedPins, period);
  const report = series === 'reports';
  const values = bins.map((b) => (report ? b.reports : b.weights ? b.kg : null));
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const top = report ? Math.max(4, Math.ceil(max / 4) * 4) : max;
  const count = values.filter((v) => v !== null).length;
  const total = values.reduce<number>((a, b) => a + (b ?? 0), 0);
  const unit = report ? 'reports' : 'kg';
  const selected = bins[picked ?? bins.length - 1];
  const x = (i: number) => 32 + (280 * i) / (bins.length - 1);
  const y = (v: number) => 166 - (144 * v) / top;
  let path = '';
  values.forEach((v, i) => {
    if (v !== null) path += (i === 0 || values[i - 1] === null ? 'M' : 'L') + x(i) + ' ' + y(v) + ' ';
  });
  const empty = report ? total === 0 : count === 0;
  return (
    <FlowSection top={137}>
      <View style={s.segment}>
        {periods.map((p) => (
          <Option
            key={p}
            label={p}
            selected={p === period}
            onPress={() => {
              setPeriod(p);
              setPicked(null);
            }}
          />
        ))}
      </View>
      <View style={s.panel}>
        <Text style={s.title}>{report ? 'Published pollution reports' : 'Measured cleanup weight'}</Text>
        <View style={s.switches}>
          {(['reports', 'kg'] as const).map((key) => (
            <Option
              key={key}
              label={key === 'reports' ? 'Reports' : 'Weight (kg)'}
              selected={series === key}
              onPress={() => setSeries(key)}
            />
          ))}
        </View>
        <Svg
          width="100%"
          height={210}
          viewBox="0 0 324 194"
          accessibilityLabel={report ? 'Published reports by period' : 'Measured kilograms by period'}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <Line
              key={i}
              x1={32}
              x2={312}
              y1={y((i * top) / 4)}
              y2={y((i * top) / 4)}
              stroke="#c9d5de"
              strokeWidth={1}
            />
          ))}
          {[0, 2, 4].map((i) => (
            <SvgText
              key={i}
              x={27}
              y={y((i * top) / 4) + 4}
              textAnchor="end"
              fontSize={13}
              fill="#3f596b"
            >
              {weightText((i * top) / 4)}
            </SvgText>
          ))}
          {!!path && <Path d={path} fill="none" stroke="#0186a8" strokeWidth={2} />}
          {bins.map((b, i) => (
            <Line
              key={b.title}
              x1={x(i)}
              x2={x(i)}
              y1={22}
              y2={166}
              stroke="#c9d5de"
              strokeWidth={0.45}
            />
          ))}
          {values.map((v, i) =>
            v === null ? null : (
              <Circle
                key={i}
                cx={x(i)}
                cy={y(v)}
                r={picked === i ? 4.5 : 3}
                fill="#fff"
                stroke="#0186a8"
                strokeWidth={1.8}
              />
            ),
          )}
          {bins.map(
            (b, i) =>
              (i === 0 || i === bins.length - 1 || (i % (bins.length <= 6 ? 2 : 3) === 0 && i < bins.length - 2)) && (
                <SvgText key={b.title} x={x(i)} y={186} textAnchor="middle" fontSize={13} fill="#3f596b">
                  {b.label}
                </SvgText>
              ),
          )}
        </Svg>
        <Text style={s.body}>
          {loading && empty
            ? 'Loading records…'
            : empty
              ? report
                ? 'No pollution reports have been published for this period.'
                : 'No cleanup weights have been recorded for this period.'
              : report
                ? 'Each report is counted on its published observation date.'
                : 'Gaps indicate periods without a weigh-in.'}
        </Text>
      </View>
      <View style={s.stats}>
        <Stat label="Period total" value={empty && !report ? '—' : weightText(total) + ' ' + unit} />
        <Stat
          label={selected.title}
          value={
            values[picked ?? bins.length - 1] === null
              ? 'No measurement'
              : weightText(values[picked ?? bins.length - 1] ?? 0) + ' ' + unit
          }
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: details }}
        onPress={() => setDetails(!details)}
        style={s.select}
      >
        <Text style={s.optionText}>{details ? 'Hide values' : 'View values by period'}</Text>
      </Pressable>
      {details &&
        bins.map((bin, i) => (
          <Pressable
            accessibilityRole="button"
            key={bin.title}
            onPress={() => setPicked(i)}
            style={s.entry}
          >
            <Text style={s.body}>{bin.title}</Text>
            <Text style={s.body}>
              {values[i] === null ? 'No measurement' : weightText(values[i] ?? 0) + ' ' + unit}
            </Text>
          </Pressable>
        ))}
    </FlowSection>
  );
}

export function WasteComposition() {
  const { c, data, loading } = useLiveData();
  const [period, setPeriod] = useState('This year');
  const [region, setRegion] = useState(c.values.impactArea || '');
  const [menu, setMenu] = useState<'region' | 'period' | null>(null);
  const [selected, setSelected] = useState('');
  const year = new Date().getUTCFullYear();
  const byId = new Map(data.events.map((e) => [e.id, e]));
  const recaps = latestMeasuredRecaps(data.recaps, data.events);
  const areas = [...new Set(recaps.map((r) => byId.get(r.event_id)!.location))].sort();
  const local: ImpactMetric[] = recaps
    .filter((r) => byId.get(r.event_id)?.location === region)
    .map((r) => ({
      metric_date: byId.get(r.event_id)!.event_date.slice(0, 10),
      total_kg: Number(r.total_kg),
      plastic_kg: 0,
      organic_kg: 0,
      other_kg: 0,
    }));
  const rows = (region ? local : data.metrics).filter(
    (m) =>
      period === 'All time' ||
      Number(m.metric_date.slice(0, 4)) === year - (period === 'Last year' ? 1 : 0),
  );
  const { categories, total } = wasteBreakdown(rows);
  const current = categories.find((item) => item.name === selected);
  const sum = categories.reduce((n, c) => n + c.kg, 0);
  let offset = 0;
  const circle = 2 * Math.PI * 64;
  return (
    <FlowSection top={134}>
      <View style={s.switches}>
        <Option
          label={region || 'All regions'}
          selected={menu === 'region'}
          onPress={() => setMenu(menu === 'region' ? null : 'region')}
        />
        <Option
          label={period}
          selected={menu === 'period'}
          onPress={() => setMenu(menu === 'period' ? null : 'period')}
        />
      </View>
      {menu && (
        <View style={s.menu}>
          {(menu === 'region' ? ['', ...areas] : ['This year', 'Last year', 'All time']).map((value) => (
            <Option
              key={value}
              label={value || 'All regions'}
              selected={(menu === 'region' ? region : period) === value}
              onPress={() => {
                if (menu === 'region') setRegion(value);
                else setPeriod(value);
                setMenu(null);
                setSelected('');
              }}
            />
          ))}
        </View>
      )}
      <View
        style={s.ring}
        accessible
        accessibilityLabel={'Total waste ' + weightText(total) + ' kilograms'}
      >
        <Svg width="100%" height="100%" viewBox="0 0 180 180">
          <Circle cx={90} cy={90} r={64} stroke="#e3edf1" strokeWidth={42} fill="none" />
          {categories.map((item) => {
            const start = offset;
            const length = sum ? (circle * item.kg) / sum : 0;
            offset += length;
            return (
              length > 0 && (
                <Circle
                  key={item.name}
                  cx={90}
                  cy={90}
                  r={64}
                  stroke={item.color}
                  strokeWidth={42}
                  fill="none"
                  rotation={-90}
                  origin="90,90"
                  strokeDasharray={[length, circle - length]}
                  strokeDashoffset={-start}
                />
              )
            );
          })}
        </Svg>
        <View pointerEvents="none" style={s.center}>
          <Text style={s.caption}>{current?.name || 'Total waste'}</Text>
          <Text numberOfLines={2} style={[s.value, { textAlign: 'center' }]}>
            {rows.length ? (current?.kg ?? total).toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 }) + ' kg' : '—'}
          </Text>
        </View>
      </View>
      <View style={s.legend}>
        {categories.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: item.name === selected }}
            key={item.name}
            onPress={() => setSelected(item.name === selected ? '' : item.name)}
            style={s.legendItem}
          >
            <View style={[s.dot, { backgroundColor: item.color }]} />
            <Text style={s.body}>
              {item.name}
              {rows.length ? ' · ' + weightText(item.kg) + ' kg' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.note}>
        {!rows.length
          ? loading
            ? 'Loading recorded weights…'
            : 'No measured weights for this selection.'
          : current
            ? (total ? weightText((100 * current.kg) / total) : '0') + '% of recorded weight'
            : 'Select a material to see its share.'}
      </Text>
    </FlowSection>
  );
}
const s = StyleSheet.create({
  segment: {
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 24,
    padding: 4,
    flexDirection: 'row',
  },
  option: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f2f4f5',
  },
  active: { backgroundColor: '#0186a8' },
  optionText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#3f596b' },
  white: { color: '#fff' },
  panel: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#edfbff',
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 10,
    gap: 8,
  },
  title: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 18, color: '#091727' },
  body: { color: '#3f596b', fontSize: 15, fontFamily: 'AfacadFlux_400Regular' },
  switches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
  stats: { flexDirection: 'row', gap: 12, marginTop: 8 },
  stat: {
    flex: 1,
    gap: 6,
    borderColor: '#c9d5de',
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: '#edfbff',
    padding: 12,
  },
  value: { fontSize: 21, fontFamily: 'AfacadFlux_700Bold', color: '#091727' },
  select: { alignSelf: 'flex-start', padding: 10 },
  entry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    padding: 8,
    borderBottomWidth: 1,
    borderColor: '#d7e1e6',
  },
  menu: { gap: 5, alignItems: 'stretch' },
  ring: { width: '84%', maxWidth: 320, aspectRatio: 1, alignSelf: 'center', marginVertical: 18 },
  center: {
    position: 'absolute',
    top: '30%',
    bottom: '30%',
    left: '28%',
    right: '28%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { fontFamily: 'AfacadFlux_400Regular', textAlign: 'center', fontSize: 15, color: '#2b2b2b' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    minHeight: 38,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  note: { fontSize: 15, fontFamily: 'AfacadFlux_400Regular', textAlign: 'center', color: '#3f596b' },
});
