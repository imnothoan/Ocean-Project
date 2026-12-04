import { tr } from '../../i18n/messages';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlowSection, SmallButton, useLiveData } from './live';
import { coastlineAreas, type CoastlineArea } from './coastlineAreas';
import { weightText } from './impactMeasurements';

function Metric({ name, value }: { name: string; value: string }) {
  return (
    <View style={s.metric}>
      <Text style={s.label}>{tr(name)}</Text>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}
function history(area: CoastlineArea) {
  const max = Math.max(1, ...area.quarters);
  return (
    <View style={s.box}>
      <Text style={s.heading}>
        {tr('Cleanup history · {value}', { value: new Date().getUTCFullYear() })}
      </Text>
      <View style={s.bars}>
        {area.quarters.map((n, i) => (
          <View
            key={i}
            style={s.column}
            accessible
            accessibilityLabel={tr('Quarter {value}, {n} completed events', { value: i + 1, n })}
          >
            <Text style={s.label}>{n}</Text>
            <View style={{ width: 22, height: (n / max) * 84, backgroundColor: '#339db2' }} />
            <Text style={s.label}>{tr('Q{value}', { value: i + 1 })}</Text>
          </View>
        ))}
      </View>
      {!area.quarters.some(Boolean) && (
        <Text style={s.muted}>{tr('No completed cleanup events recorded this year.')}</Text>
      )}
    </View>
  );
}
export function AreaDetail({ compare = false }: { compare?: boolean }) {
  const { c, data, loading } = useLiveData();
  const areas = coastlineAreas(data);
  const first = areas.find((a) => a.location === c.values.area) ?? areas[0];
  const otherOptions = areas.filter((a) => a !== first);
  const second = otherOptions.find((a) => a.location === c.values.compareArea);
  const [picker, setPicker] = useState<'area' | 'compareArea' | null>(null);
  if (!first)
    return (
      <FlowSection top={143}>
        <Text style={s.muted}>
          {loading ? tr('Loading coastlines…') : tr('No coastal records available.')}
        </Text>
      </FlowSection>
    );
  function choose(key: 'area' | 'compareArea', area: CoastlineArea) {
    if (key === 'area' && c.values.compareArea === area.location) c.setValue('compareArea', '');
    c.setValue(key, area.location);
    setPicker(null);
  }
  const records = (a: CoastlineArea) => [
    String(a.reports),
    String(a.events),
    a.measured ? weightText(a.kg) + ' kg' : '—',
    String(a.references.length),
  ];
  const names = ['Visible reports', 'Listed events', 'Waste collected', 'Research records'];
  return (
    <FlowSection top={138}>
      <View style={s.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: picker === 'area' }}
          onPress={() => setPicker(picker === 'area' ? null : 'area')}
          style={s.select}
        >
          <Text style={s.option}>{first.location} ▾</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={s.compare}
          onPress={() =>
            compare ? setPicker(picker === 'compareArea' ? null : 'compareArea') : c.go('311:869')
          }
        >
          <Text style={s.option}>
            {compare ? (second?.location || 'Choose area') + ' ▾' : tr('Compare')}
          </Text>
        </Pressable>
      </View>
      {!!picker && (
        <View style={s.box}>
          {(picker === 'area' ? areas : otherOptions).map((a) => (
            <SmallButton
              key={a.location}
              label={a.location}
              selected={a === (picker === 'area' ? first : second)}
              onPress={() => choose(picker, a)}
            />
          ))}
          {picker === 'compareArea' && !otherOptions.length && (
            <Text style={s.muted}>{tr('A second area is needed to compare records.')}</Text>
          )}
        </View>
      )}
      {compare ? (
        <View style={s.box}>
          <Text style={s.heading}>{tr('Overview')}</Text>
          <View style={s.tableRow}>
            <View style={s.cell} />
            <Text style={[s.cell, s.label]}>{first.location}</Text>
            <Text style={[s.cell, s.label]}>{second?.location || tr('Choose area')}</Text>
          </View>
          {names.map((n, i) => (
            <View key={n} style={s.tableRow}>
              <Text style={[s.cell, s.label]}>{n}</Text>
              <Text style={[s.cell, s.value]}>{records(first)[i]}</Text>
              <Text style={[s.cell, s.value]}>{second ? records(second)[i] : '—'}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={s.box}>
          <Text style={s.heading}>{tr('Key metrics')}</Text>
          <View style={s.grid}>
            {names.map((n, i) => (
              <Metric key={n} name={n} value={records(first)[i]} />
            ))}
          </View>
        </View>
      )}
      {history(first)}
      {first.references.map((r) => (
        <Pressable
          key={r.id}
          testID={'field-observation-' + r.id}
          accessibilityLabel={tr('Field observation. {subtitle}. {citation}', {
            subtitle: r.subtitle,
            citation: r.citation,
          })}
          accessibilityRole="link"
          onPress={() => c.run(() => Linking.openURL(r.source_url))}
          style={s.box}
        >
          <Text style={s.heading}>{tr('Field observation')}</Text>
          <Text style={s.label}>
            {r.subtitle} · {r.observed_period}
          </Text>
          <Text style={s.option}>{r.citation} ↗</Text>
        </Pressable>
      ))}
      {!compare && (
        <View style={s.links}>
          <SmallButton
            label={tr('Waste composition')}
            onPress={() => {
              c.setValue('impactArea', first.location);
              c.go('311:771');
            }}
          />
          <SmallButton label={tr('Network trends')} onPress={() => c.go('311:716')} />
          {first.recapEvents.map((id) => (
            <SmallButton
              key={id}
              label={data.events.find((e) => e.id === id)?.title || tr('Event impact')}
              onPress={() => {
                c.setValue('eventId', id);
                c.go('311:1159');
              }}
            />
          ))}
        </View>
      )}
    </FlowSection>
  );
}
const s = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 22,
    padding: 4,
  },
  select: { flex: 1, padding: 8, justifyContent: 'center' },
  compare: {
    flex: 1,
    backgroundColor: '#cff3fb',
    padding: 8,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#12667b' },
  box: { borderWidth: 1, borderColor: '#c9d5de', borderRadius: 16, padding: 12, gap: 8, marginTop: 6 },
  heading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 19, color: '#10476d' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#95d8e6',
    backgroundColor: '#f5fdff',
    padding: 10,
    minHeight: 72,
    justifyContent: 'space-between',
  },
  label: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, color: '#30495d' },
  value: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#0186a8' },
  muted: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, color: '#3f596b' },
  bars: {
    flexDirection: 'row',
    height: 144,
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderColor: '#c9d5de',
    gap: 5,
  },
  column: { flex: 1, alignItems: 'center', gap: 3 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tableRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#ecf1f4',
    paddingVertical: 7,
  },
  cell: { flex: 1 },
});
