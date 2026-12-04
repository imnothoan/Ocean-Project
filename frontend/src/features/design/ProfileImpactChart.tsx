import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, uiLocale } from '../../i18n/messages';
import type { ImpactMetric } from '../../lib/services';
import { monthlyTotals, weightText } from './impactMeasurements';
import { useLiveData } from './live';

export function ProfileImpactChart({
  readings,
}: {
  readings: Pick<ImpactMetric, 'metric_date' | 'total_kg'>[];
}) {
  const { c, data, loading } = useLiveData();
  const [series, setSeries] = useState<'weight' | 'xp'>('weight');
  const [expanded, setExpanded] = useState(false);
  const year = new Date().getUTCFullYear();
  const weight = series === 'weight';
  const unit = weight ? 'kg' : 'XP';
  const ready = !c.user || (weight ? data.hasCleanupReadings : data.earnings !== null);
  const bins = monthlyTotals(
    weight
      ? readings.map((r) => ({ day: r.metric_date, amount: Number(r.total_kg) }))
      : (data.earnings ?? []).map((r) => ({ day: r.earned_at, amount: r.xp })),
    year,
  );
  const measured = bins.filter((value): value is number => value !== null);
  const total = measured.reduce((sum, value) => sum + value, 0);
  const max = Math.max(1, ...measured);
  const month = (i: number) =>
    new Date(Date.UTC(year, i, 1)).toLocaleDateString(uiLocale(), { month: 'short', timeZone: 'UTC' });
  const description = bins
    .flatMap((value, i) => (value === null ? [] : [month(i) + ' ' + weightText(value) + ' ' + unit]))
    .join(', ');

  function openHistory() {
    if (weight) {
      c.setValue('historyKind', 'Event check-ins');
      c.setValue('historyPeriod', 'This year');
      c.go('311:1412');
    } else {
      c.setValue('pointsKind', 'All activities');
      c.go('263:2756');
    }
  }

  return (
    <View testID="profile-monthly-impact" style={s.card}>
      <Text accessibilityRole="header" style={s.title}>
        {tr('Monthly impact · {year}', { year })}
      </Text>
      <View style={s.tabs}>
        {(['weight', 'xp'] as const).map((key) => (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: series === key }}
            onPress={() => {
              setSeries(key);
              setExpanded(false);
            }}
            style={[s.tab, series === key && s.active]}
          >
            <Text style={[s.tabLabel, series === key && s.activeLabel]}>
              {key === 'weight' ? tr('Waste (kg)') : 'XP'}
            </Text>
          </Pressable>
        ))}
      </View>
      {ready && measured.length > 0 ? (
        <>
          <Text style={s.total}>
            {weightText(total)} {unit}
          </Text>
          <Text style={s.caption}>
            {tr(weight ? 'Team weight at cleanups you attended' : 'XP earned this year')}
          </Text>
          <View accessible accessibilityRole="image" accessibilityLabel={description} style={s.bars}>
            {bins.map((value, i) => (
              <View key={i} style={s.column}>
                {value !== null && (
                  <View style={[s.bar, { height: value ? Math.max(3, (96 * value) / max) : 2 }]} />
                )}
              </View>
            ))}
          </View>
          <View style={s.axis}>
            {[0, 3, 6, 9].map((i) => (
              <Text key={i} style={s.tick}>
                {month(i)}
              </Text>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
            style={s.history}
          >
            <Text style={s.link}>{tr(expanded ? 'Hide values' : 'View values by period')}</Text>
          </Pressable>
          {expanded &&
            bins.map(
              (amount, i) =>
                amount !== null && (
                  <View key={i} style={s.entry}>
                    <Text style={s.caption}>{month(i)}</Text>
                    <Text style={s.caption}>
                      {weightText(amount)} {unit}
                    </Text>
                  </View>
                ),
            )}
        </>
      ) : (
        <Text style={s.caption}>
          {tr(
            !ready
              ? loading
                ? 'Loading records…'
                : 'Records unavailable'
              : weight
                ? 'No cleanup weights recorded for you this year.'
                : 'No XP earned this year.',
          )}
        </Text>
      )}
      <Pressable accessibilityRole="button" testID="721:275" onPress={openHistory} style={s.history}>
        <Text style={s.link}>{tr(weight ? 'Event check-ins' : 'Points history')} ›</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    marginVertical: 6,
    padding: 12,
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#c9d5de',
    backgroundColor: '#edfbff',
  },
  title: { color: '#091727', fontFamily: 'AfacadFlux_700Bold', fontSize: 18 },
  tabs: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 2,
    borderRadius: 16,
    backgroundColor: '#d6ecf2',
  },
  tab: {
    minWidth: 52,
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
  },
  active: { backgroundColor: '#086c84' },
  tabLabel: { fontFamily: 'AfacadFlux_600SemiBold', color: '#275367', fontSize: 15 },
  activeLabel: { color: '#fff' },
  total: { fontFamily: 'AfacadFlux_700Bold', color: '#103d50', fontSize: 22 },
  caption: { color: '#3f596b', fontFamily: 'AfacadFlux_400Regular', fontSize: 15 },
  entry: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  bars: {
    height: 103,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomColor: '#7896a4',
    borderBottomWidth: 1,
  },
  column: { flex: 1, alignItems: 'center' },
  bar: { width: '65%', backgroundColor: '#2698ad', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: 'row' },
  tick: { flex: 1, paddingLeft: 2, fontFamily: 'AfacadFlux_400Regular', fontSize: 14, color: '#3f596b' },
  history: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { color: '#086c84', fontFamily: 'AfacadFlux_700Bold', fontSize: 16 },
});
