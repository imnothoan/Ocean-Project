import { coastlineAreas, type CoastlineArea } from './coastlineAreas';
import { inImpactPeriod, regionalWeighIns, wasteBreakdown, weightText } from './impactMeasurements';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SlidingSheet } from './SlidingSheet';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from './live';
import { Image } from 'expo-image';
import Svg, { Circle } from 'react-native-svg';
import { eventPhotoUrl } from './eventPhotos';
import { action, type Controller } from './workflow';
import type { ProjectData } from './useProjectData';
import { levelFor } from './activity';
import { matchesQuery } from './communityView';
import OceanMap from './OceanMap';

function totals(data: ProjectData) {
  return data.metrics.reduce(
    (s, r) => ({
      total: s.total + Number(r.total_kg),
      plastic: s.plastic + Number(r.plastic_kg),
      organic: s.organic + Number(r.organic_kg),
      other: s.other + Number(r.other_kg),
    }),
    { total: 0, plastic: 0, organic: 0, other: 0 },
  );
}
function AreaMap({ areas }: { areas?: CoastlineArea[] }) {
  const { c, data } = useLiveData();
  const places = (areas ?? coastlineAreas(data)).flatMap((a) => {
    const coordinate = a.coordinate;
    if (!coordinate) return [];
    return [{ id: a.location, title: a.location + ' · ' + a.reports + ' reports', coordinate }];
  });
  return (
    <View style={{ flex: 1, overflow: 'hidden', borderRadius: 10 }}>
      <OceanMap
        places={places}
        onSelect={(location) => {
          c.setValue('area', location);
          c.go('311:942');
        }}
      />
    </View>
  );
}

function CompositionChart({
  categories,
}: {
  categories: ReturnType<typeof wasteBreakdown>['categories'];
}) {
  const sum = categories.reduce((total, item) => total + item.kg, 0);
  let offset = 0;
  const circumference = 2 * Math.PI * 40;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" accessibilityLabel="Waste composition">
      <Circle cx={50} cy={50} r={40} stroke="#e5ecef" strokeWidth={14} fill="none" />
      {categories.map((item) => {
        if (!item.kg || !sum) return null;
        const share = item.kg / sum;
        const start = offset;
        const length = circumference * share;
        offset += length;
        return (
          <Circle
            key={item.name}
            cx={50}
            cy={50}
            r={40}
            fill="none"
            strokeWidth={14}
            stroke={item.color}
            strokeDasharray={[length, circumference - length]}
            strokeDashoffset={-start}
            rotation={-90}
            origin="50,50"
          />
        );
      })}
    </Svg>
  );
}

export function AdminReportMetrics() {
  const { data, loading } = useLiveData();
  const [region, setRegion] = useState('');
  const [period, setPeriod] = useState('All time');
  const [picker, setPicker] = useState<'region' | 'period'>();
  const readings = regionalWeighIns(data.recaps, data.events);
  const locations = [
    ...new Set(
      [...data.reports.map((r) => r.location), ...readings.map((r) => r.location)].filter(Boolean),
    ),
  ].sort();
  const reports = data.reports.filter(
    (r) => (!region || r.location === region) && inImpactPeriod(r.created_at, period),
  );
  const weights = (region ? readings.filter((r) => r.location === region) : data.metrics).filter((r) =>
    inImpactPeriod(r.metric_date, period),
  );
  const { categories, total } = wasteBreakdown(weights);
  const areas = coastlineAreas({
    reports,
    sharedPins: [],
    events: [],
    recaps: [],
    observations: [],
  }).filter((area) => area.coordinate);
  const resolved = reports.filter((r) => r.status === 'resolved').length;
  const open = reports.filter((r) => r.status === 'submitted' || r.status === 'reviewing').length;
  return (
    <FlowSection top={130}>
      <View style={styles.actions}>
        <SmallButton label={region || 'All locations'} onPress={() => setPicker('region')} />
        <SmallButton label={period} onPress={() => setPicker('period')} />
      </View>
      {picker && (
        <SlidingSheet
          id="admin-report-filter"
          title={picker === 'region' ? 'Location' : 'Time period'}
          edge="bottom"
          onClose={() => setPicker(undefined)}
        >
          {(dismiss) =>
            (picker === 'region' ? ['', ...locations] : ['All time', 'This year', 'Last year']).map(
              (value) => (
                <SmallButton
                  key={value}
                  label={value || 'All locations'}
                  selected={value === (picker === 'region' ? region : period)}
                  onPress={() =>
                    dismiss(() => (picker === 'region' ? setRegion(value) : setPeriod(value)))
                  }
                />
              ),
            )
          }
        </SlidingSheet>
      )}
      <View style={adminStyles.cards}>
        {[
          [
            'Waste weight',
            weights.length ? weightText(total) + ' kg' : '—',
            weights.length ? 'Recorded' : 'No weights yet',
          ],
          ['Resolved', String(resolved), reports.length + ' reports'],
          ['Open reports', String(open), 'Needs review'],
        ].map(([title, value, caption]) => (
          <View key={title} style={adminStyles.card}>
            <Text style={styles.body}>{title}</Text>
            <Text style={styles.heading}>
              {loading && !weights.length && !reports.length ? '…' : value}
            </Text>
            <Text style={styles.body}>{caption}</Text>
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        Reported locations
      </Text>
      {areas.length ? (
        <View style={adminStyles.map}>
          <AreaMap areas={areas} />
        </View>
      ) : (
        <Text style={styles.body}>
          {loading ? 'Loading reports…' : 'No reports with coordinates in this selection.'}
        </Text>
      )}
      <Text accessibilityRole="header" style={styles.heading}>
        Waste composition
      </Text>
      {weights.length ? (
        <>
          <View style={adminStyles.chart}>
            <CompositionChart categories={categories} />
          </View>
          {categories.map((item) => (
            <View key={item.name} style={adminStyles.legend}>
              <View style={[adminStyles.swatch, { backgroundColor: item.color }]} />
              <Text style={[styles.body, { flex: 1 }]}>{item.name}</Text>
              <Text style={styles.title}>{weightText(item.kg)} kg</Text>
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.body}>
          {loading ? 'Loading weights…' : 'No weights recorded for this selection.'}
        </Text>
      )}
    </FlowSection>
  );
}
const adminStyles = StyleSheet.create({
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: {
    flexGrow: 1,
    flexBasis: '29%',
    minWidth: 82,
    padding: 8,
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 10,
  },
  map: { height: 288, overflow: 'hidden', borderRadius: 12 },
  chart: { width: 130, height: 130, alignSelf: 'center' },
  legend: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 3 },
  swatch: { width: 15, height: 15, borderRadius: 4 },
});

export function RecapPhotos({ cover, recap }: { cover?: string | null; recap?: string | null }) {
  const photos = [
    [cover, 'Event cover'],
    [recap, 'Recap photo'],
  ].filter(([path]) => path);
  return (
    <View
      style={{
        flexDirection: 'row',
        flex: 1,
        gap: 6,
        alignItems: 'stretch',
        backgroundColor: '#edfbff',
        borderRadius: 10,
        overflow: 'hidden',
      }}
    >
      {photos.length ? (
        photos.map(([path, label]) => (
          <Image
            key={label}
            accessibilityLabel={label!}
            source={{ uri: eventPhotoUrl(path) }}
            contentFit="cover"
            style={{ flex: 1 }}
          />
        ))
      ) : (
        <Text style={[styles.body, { alignSelf: 'center', flex: 1, textAlign: 'center' }]}>
          No event photos yet.
        </Text>
      )}
    </View>
  );
}

export function AreaList({ filterOpen, close }: { filterOpen: boolean; close: () => void }) {
  const { c, data, loading } = useLiveData();
  const filter = c.values.areaFilter || 'All locations';
  const options = ['All locations', 'With reports', 'With measured waste', 'Research sites'];
  const areas = coastlineAreas(data)
    .filter((a) => matchesQuery(c.values.areaQuery || '', a.location) &&
      (filter === 'With reports' ? a.reports > 0 : filter === 'With measured waste' ? a.measured > 0 :
        filter === 'Research sites' ? a.references.length > 0 : true))
    .sort((a, b) => (c.values.areaSort === 'recovered' ? b.kg - a.kg : b.reports - a.reports));
  const pick = (location: string) => {
    c.setValue('area', location);
    c.go('311:942');
  };
  return (
    <View style={{ gap: 8 }}>
      {filterOpen && (
        <SlidingSheet id="area-ranking-filter" title="Filter coastlines" edge="bottom" onClose={close}>
          {(dismiss) => options.map((label) => (
            <SmallButton key={label} label={label} selected={label === filter}
              onPress={() => dismiss(() => c.setValue('areaFilter', label))} />
          ))}
        </SlidingSheet>
      )}
      <Text accessibilityRole="header" style={styles.heading}>{filter === 'All locations' ? 'Coastlines' : filter}</Text>
      {areas.map((a) => (
        <ListRow
          key={a.location}
          title={a.location}
          description={[a.reports+' visible reports',a.events+' events',a.measured ? weightText(a.kg)+' kg recorded' : '',a.references.length ? 'Research site' : ''].filter(Boolean).join(' · ')}
          onPress={() => pick(a.location)}
        />
      ))}
      {!areas.length && (
        <Text style={styles.body}>{loading ? 'Loading locations…' : 'No locations match.'}</Text>
      )}
    </View>
  );
}
export function AdminOverview() {
  const { c, data } = useLiveData();
  const pending = data.reports.filter((r) => r.status === 'submitted' || r.status === 'reviewing');
  const today = new Date().toLocaleDateString();
  const t = totals(data);
  return (
    <FlowSection top={140}>
      <ListRow
        title="New reports today"
        description={String(
          data.reports.filter((r) => new Date(r.created_at).toLocaleDateString() === today).length,
        )}
      />
      <ListRow
        title="Awaiting review"
        description={pending.length + ' reports'}
        onPress={() => c.go('292:4022')}
      />
      <ListRow
        title="Volunteer applications"
        description={data.applications.filter((a) => a.status === 'pending').length + ' pending'}
        onPress={() => c.go('605:523')}
      />
      <ListRow
        title="Active cleanup events"
        description={
          data.events.filter((e) => !e.ended_at && Date.parse(e.event_date) >= Date.now()).length +
          ' upcoming'
        }
      />
      <ListRow
        title="Waste collected"
        description={data.metrics.length ? weightText(t.total) + ' kg recorded' : 'No weight recorded'}
        onPress={() => c.go('292:4198')}
      />
      <Text style={styles.heading}>Recent activity</Text>
      {data.reports.slice(0, 4).map((r) => (
        <ListRow
          key={r.id}
          title={r.title}
          description={r.location + ' · ' + r.status}
          onPress={() => {
            c.setValue('reportId', r.id);
            c.go('692:816');
          }}
        />
      ))}
    </FlowSection>
  );
}
export function AdminFinance() {
  const { c } = useLiveData();
  return (
    <FlowSection top={146}>
      <ListRow
        title="Campaigns"
        description="Public financial totals have not been published."
        onPress={() => c.go('1581:1359')}
      />
      <ListRow
        title="My contribution history"
        description="Pledges and confirmed contributions for your account."
        onPress={() => c.go('1581:1920')}
      />
    </FlowSection>
  );
}
export function impactBindings(c: Controller, data: ProjectData) {
  const { id, binding: b, values: v } = c;
  const total = totals(data);
  if (id === '311:488') {
    const areas = coastlineAreas(data);
    Object.assign(b.labels, {
      '311:4347': 'Coastlines',
      '311:4348': String(areas.length),
      '311:4353': data.metrics.length ? weightText(total.total) + ' kg' : '—',
      '311:4358': String(data.events.length),
      '311:501': 'Latest activities',
    });
    b.replacements['311:4374'] = <AreaMap />;
    for (const n of [
      '311:4394',
      '311:4395',
      '311:4419',
      '311:4399',
      '311:4403',
      '311:4407',
      '311:4411',
      '311:4415',
      '1683:645',
      '1683:646',
      '311:4496',
    ])
      b.hidden.add(n);
    b.labels['311:556'] = 'Coastlines';
    action(c, ['networkTrends'], () => c.go('311:716'));
    action(c, ['311:4350','311:4351','311:4352','311:4353'], () => { c.setValue('impactArea',''); c.go('311:771'); });
    action(c, ['311:4355','311:4363','311:4357','311:4358'], () => c.go('258:614'));
    action(c, ['311:4345','311:4369','311:4347','311:4348'], () => c.go('311:579'));
    action(c, ['networkMapLink'], () => c.go('311:1093'));
    const recent = data.recaps.slice(0, 2);
    [
      ['311:4427', '311:4428', '311:4429', '311:4445'],
      ['311:4459', '311:4460', '311:4461', '311:4462'],
    ].forEach(([a, b1, d, e], i) => {
      const r = recent[i],
        event = data.events.find((e) => e.id === r?.event_id);
      Object.assign(b.labels, {
        [a]: event?.title || (!i ? 'No recaps yet' : ''),
        [b1]: r ? new Date(r.created_at).toLocaleDateString() : '',
        [d]: event?.location || '',
        [e]: r?.total_kg != null ? r.total_kg + ' kg recorded' : '',
      });
    });
    ['311:4423', '311:4457'].forEach((n, i) => {
      if (!recent[i]) {
        if (i === 1) for (const empty of ['311:4457', '311:4458', '311:4463']) b.hidden.add(empty);
        return;
      }
      action(c, [n], () => {
        c.setValue('eventId', recent[i].event_id);
        c.go('311:1159');
      });
    });
  }
  if (id === '311:1280') {
    const own = data.reports.filter((r) => r.owner_id === c.user?.id);
    const wildlife = own.filter((r) => r.category === 'animal');
    const verified = wildlife.filter((r) => r.status === 'resolved').length;
    const level = levelFor(data.points + data.claims.reduce((s, r) => s + r.cost, 0));
    Object.assign(b.labels, {
      '311:1300': 'Wildlife reports',
      '311:1301': String(wildlife.length),
      '335:5886': 'Verified wildlife reports',
      '335:5887': String(verified),
      '311:1308': 'Wildlife reporting',
      '335:5794': '—',
      '335:5800': String(verified),
      '335:5799': 'Verified sightings',
      '335:5804': '—',
      '335:5809': '—',
      '311:1319': level.name,
      '311:1320': 'Earned from recorded activities',
      '323:5784': 'Level ' + level.number,
      '323:5786': data.points + ' pts',
    });
  }
  if (id === '722:6967') {
    b.labels['722:7083'] = data.profile.display_name || 'Moderator';
    b.labels['722:7085'] = 'Administrator';
    action(c, ['727:460', '727:461'], () => {
      c.setValue('applicationStatus', 'approved');
      c.go('605:523');
    });
    action(c, ['727:455', '727:456'], () => {
      c.setValue('applicationStatus', 'pending');
      c.go('605:523');
    });
    b.labels['727:465'] = 'Community profiles';
    action(c, ['727:465'], () => c.go('666:2965'));
  }

}
