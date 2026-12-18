import { useState } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { tr, uiLocale } from '../../../i18n/messages';
import { Artwork, Copy, Frame, Hotspot, Surface } from '../components';
import { SmallButton, useLiveData } from '../live';
import { SlidingSheet } from '../SlidingSheet';
import { vnd } from '../vietqr';
import type { Activity } from '../activity';
import { ecoImpactSummary, ecoLevel, ecoPeriods, weightText } from '../impactMeasurements';

type Box = [number, number, number, number];
type Icon = { source: number; width: number; height: number };
const icon = (source: number, width: number, height: number): Icon => ({ source, width, height });
const icons = {
  waste: icon(require('../../../../assets/figma/mobile/940df.svg'), 32, 32),
  report: icon(require('../../../../assets/figma/mobile/63df4.svg'), 16.96, 20.06),
  coastline: icon(require('../../../../assets/figma/mobile/12dc5.svg'), 32, 27),
  support: icon(require('../../../../assets/figma/mobile/6534c.svg'), 32, 25),
  cleanup: icon(require('../../../../assets/figma/mobile/5d788.svg'), 32, 32),
  learning: icon(require('../../../../assets/figma/mobile/cce71.svg'), 15.32, 15.37),
  reward: icon(require('../../../../assets/figma/mobile/456fb.svg'), 114, 114),
};
const activityIcons: Record<Activity['kind'], Icon> = {
  'Event check-ins': icons.cleanup,
  'Verified reports': icons.report,
  Learning: icons.learning,
  'Community support': icons.support,
  Rewards: icons.reward,
};
/** Fits an icon around a Figma icon's centre without stretching the artwork. */
function iconBox([cx, cy]: [number, number], { width, height }: Icon, size: number): Box {
  const k = size / Math.max(width, height);
  return [cx - (width * k) / 2, cy - (height * k) / 2, width * k, height * k];
}
/** The Figma ring is a teal sector under a white disc; the sector sweeps the level progress. */
function Progress({ fraction }: { fraction: number }) {
  const r = 63.5;
  const angle = fraction * 2 * Math.PI;
  const x = r + r * Math.sin(angle);
  const y = r - r * Math.cos(angle);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 127 127">
      {fraction >= 1 ? (
        <Circle cx={r} cy={r} r={r} fill="#43C4D6" />
      ) : fraction > 0 ? (
        <Path
          d={`M${r} ${r}L${r} 0A${r} ${r} 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y}Z`}
          fill="#43C4D6"
        />
      ) : null}
    </Svg>
  );
}

const body = { fontFamily: 'AfacadFlux_400Regular', lineHeight: 18.0, color: '#2b2b2b' } as const;
const number = { ...body, fontSize: 15, color: '#091727', textAlign: 'left' } as const;
const caption = { ...body, fontSize: 14, lineHeight: 16.8, color: '#3f596b', textAlign: 'left' } as const;
const row = { ...body, fontSize: 15, textAlign: 'left' } as const;
const centre = { fontFamily: 'AfacadFlux_500Medium', fontSize: 16, lineHeight: 19.2, color: '#2b2b2b', textAlign: 'center' } as const;
const pill = { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 16.8, color: '#3f596b', textAlign: 'left' } as const;
const tile = { fill: '#edfbff', radius: 10, stroke: [1, '#c9d5de'] as [number, string] };

// Figma 311:1280 · Frame 10 - Eco-Impact Metrics
export function Frame10EcoImpactMetricsScreen() {
  const { c, data, loading } = useLiveData();
  const [picker, setPicker] = useState<'period' | 'region'>();
  const period = c.values.ecoPeriod || 'All time';
  const region = c.values.ecoRegion || '';
  const summary = ecoImpactSummary(data, c.user?.id, period, region);
  const level = ecoLevel(data);
  const ready = !c.user || data.earnings !== null;
  const wait = (text: string, id?: string) =>
    loading || (id === 'donated' && c.user && data.myDonations === null) ? '…' : text;
  const tiles = [
    {
      id: 'waste',
      nodes: ['335:5797', '335:5813', '335:5800', '335:5799'],
      at: [32, 380] as const,
      icon: icons.waste,
      centre: [54, 409] as [number, number],
      size: 30,
      label: 'Waste collected',
      value: weightText(summary.kg) + ' kg',
      empty: summary.kg === 0 && ['Join a cleanup', '258:426'],
      route: '311:1412',
    },
    {
      id: 'reports',
      nodes: ['335:5807', '335:5833', '335:5809', '335:5808'],
      at: [202, 380] as const,
      icon: icons.report,
      centre: [223, 407] as [number, number],
      size: 26,
      label: 'Reports resolved',
      value: summary.reports.resolved + '/' + summary.reports.total,
      empty: summary.reports.total === 0 && ['Report an issue', '230:1093'],
      route: '230:1379',
    },
    {
      id: 'area',
      nodes: ['335:5792', '335:5857', '335:5794', '335:5793'],
      at: [32, 462] as const,
      icon: icons.coastline,
      centre: [53, 488.5] as [number, number],
      size: 32,
      label: 'Coastline cleaned',
      value: weightText(summary.area) + ' m²',
      empty: summary.area === 0 && ['Join a cleanup', '258:426'],
      route: '311:579',
    },
    {
      id: 'donated',
      nodes: ['335:5802', '335:5859', '335:5804', '335:5803'],
      at: [202, 462] as const,
      icon: icons.support,
      centre: [223, 489] as [number, number],
      size: 32,
      label: 'Donated',
      value: vnd(summary.donated),
      empty: summary.donated === 0 && ['Support an event', '258:426'],
      // The most recent event the member gave to, else the event list.
      route: summary.donatedEvents[0] ? '258:735' : '258:426',
      eventId: summary.donatedEvents[0],
    },
  ];
  const recent = loading && !summary.recent.length ? null : summary.recent;
  return (
    <Frame toolbar={{ title: tr('Eco-Impact Metrics'), backId: '311:1388' }} id="311:1280" width={393.0} height={852} background={'#ffffff'}>
      {/* Card 3 · Recent activity */}
      <Surface node="311:1307" box={[22, 554, 350, 188]} fill="transparent" radius={10} stroke={[1, '#c9d5de']} />
      <Copy node="311:1308" box={[44, 563, 205, 27]} text={tr('Recent activity')} typeStyle={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 24.0, color: '#2b2b2b', textAlign: 'left' }} />
      {recent?.length ? (
        recent.map((activity, i) => {
          const y = i * 70;
          const [square, title, value, art] = i
            ? ['335:5888', '335:5886', '335:5887', '335:5918']
            : ['311:1290', '311:1300', '311:1301', '335:5868'];
          return [
            <Surface key={square} node={square} box={[43.91, 603.61 + y, 54.78, 54.78]} {...tile} />,
            <Artwork key={art} node={art} box={iconBox([71.3, 631 + y], activityIcons[activity.kind], 30)} source={activityIcons[activity.kind].source} />,
            <Copy key={title} node={title} box={[107, 608 + y, 250, 20]} text={activity.title} typeStyle={row} />,
            <Copy
              key={value}
              node={value}
              box={[107, 628 + y, 250, 20]}
              text={tr('{value} · {value2}{points} pts', {
                value: new Date(activity.date).toLocaleDateString(uiLocale()),
                value2: activity.points > 0 ? '+' : '',
                points: activity.points,
              })}
              typeStyle={row}
            />,
          ];
        })
      ) : (
        <Copy node="311:1300" box={[44, 608, 313, 20]} text={recent ? tr('No activity in this period') : '…'} typeStyle={row} />
      )}
      {/* Card 2 · Statistics */}
      <Surface node="335:5861" box={[22, 368, 350, 176]} fill="transparent" radius={10} stroke={[1, '#c9d5de']} />
      {tiles.map((t) => {
        const [x, y] = t.at;
        const text = x + 44;
        const [plate, art, value, label] = t.nodes;
        return [
          <Surface key={plate} node={plate} box={[x, y, 159, 71]} {...tile} />,
          <Artwork key={art} node={art} box={iconBox(t.centre, t.icon, t.size)} source={t.icon.source} />,
          <Copy key={value} node={value} box={[text, y + 13, 109, 20]} text={wait(t.empty ? tr(t.empty[0]) : t.value, t.id)} typeStyle={number} />,
          <Copy key={label} node={label} box={[text, y + 38, 109, 19]} text={tr(t.label)} typeStyle={caption} />,
        ];
      })}
      {/* Card 1 · Level */}
      <Surface node="311:1317" box={[22, 183, 350, 174]} fill="transparent" radius={10} stroke={[1, '#c9d5de']} />
      <Copy node="311:1318" box={[197, 222, 143, 20]} text={tr('Your Eco-Impact Rating')} typeStyle={{ ...row, color: '#2b2b2b' }} />
      <Copy node="311:1319" box={[197, 262, 163, 25]} text={ready ? tr(level.name) : '…'} typeStyle={{ fontFamily: 'AfacadFlux_700Bold', fontSize: 19, lineHeight: 22.8, color: '#2b2b2b', textAlign: 'left' }} />
      <Copy
        node="311:1320"
        box={[197, 286, 167, 25]}
        text={!ready ? '' : level.target == null ? tr('Top level reached') : tr('{n} pts to next level', { n: level.remaining.toLocaleString(uiLocale()) })}
        typeStyle={{ fontFamily: 'AfacadFlux_400Regular', fontSize: 19, lineHeight: 22.8, color: '#2b2b2b', textAlign: 'left' }}
      />
      <Artwork node="323:5776" box={[46, 207, 127, 127]} source={require('../../../../assets/figma/mobile/94853.svg')} />
      <Artwork node="323:5782" box={[46, 207, 127, 127]} content={<Progress fraction={ready ? level.fraction : 0} />} />
      <Artwork node="323:5778" box={[55, 216, 110, 110]} source={require('../../../../assets/figma/mobile/ac0ff.svg')} />
      <Copy node="323:5784" box={[61, 250, 97, 21]} text={tr('Level {number}', { number: level.number })} typeStyle={centre} />
      <Copy node="323:5786" box={[61, 269, 97, 21]} text={ready ? tr('{points} pts', { points: level.points.toLocaleString(uiLocale()) }) : '…'} typeStyle={centre} />
      {/* Filters */}
      <Surface node="311:1310" box={[211, 132, 160, 36]} fill={'#ffffff'} radius={20} stroke={[1, 'rgba(201,213,222,0.4)']} />
      <Copy node="311:1311" box={[259, 140, 86, 19]} text={region || tr('All regions')} typeStyle={pill} />
      <Artwork node="311:1312" box={[349, 147, 10.54, 6.25]} source={require('../../../../assets/figma/mobile/6b377.svg')} />
      <Artwork node="311:1378" box={[226, 139, 16.96, 20.06]} source={require('../../../../assets/figma/mobile/d91ff.svg')} />
      <Surface node="311:1314" box={[22, 132, 160, 36]} fill={'#ffffff'} radius={20} stroke={[1, 'rgba(201,213,222,0.4)']} />
      <Copy node="311:1315" box={[64, 140, 86, 19]} text={tr(period)} typeStyle={pill} />
      <Artwork node="311:1316" box={[155, 147, 10.54, 6.25]} source={require('../../../../assets/figma/mobile/6b377.svg')} />
      <Artwork node="311:1377" box={[35, 139, 20, 20]} source={require('../../../../assets/figma/mobile/4899e.svg')} />
      {/* Tap targets sit above every painted layer. */}
      <Hotspot box={[22, 132, 160, 36]} testID="eco-period-filter" label={tr('Choose period') + ', ' + tr(period)} onPress={() => setPicker('period')} />
      <Hotspot box={[211, 132, 160, 36]} testID="eco-region-filter" label={tr('Choose region') + ', ' + (region || tr('All regions'))} onPress={() => setPicker('region')} />
      {tiles.map((t) => (
        <Hotspot
          key={t.id}
          box={[t.at[0], t.at[1], 159, 71]}
          testID={'eco-tile-' + t.id}
          label={tr(t.label) + ': ' + wait(t.empty ? tr(t.empty[0]) : t.value, t.id)}
          onPress={() => {
            if (t.empty) return c.go(t.empty[1]);
            if ('eventId' in t && t.eventId) c.setValue('eventId', t.eventId);
            c.go(t.route);
          }}
        />
      ))}
      <Hotspot box={[22, 554, 350, 188]} testID="eco-recent" label={tr('Recent activity')} onPress={() => c.go('311:1412')} />
      {picker && (
        <SlidingSheet
          id="eco-impact-filter"
          title={picker === 'period' ? tr('Choose period') : tr('Choose region')}
          edge="bottom"
          onClose={() => setPicker(undefined)}
        >
          {(dismiss) =>
            picker === 'period'
              ? ecoPeriods.map((value) => (
                  <SmallButton
                    key={value}
                    label={tr(value)}
                    selected={period === value}
                    onPress={() => dismiss(() => c.setValue('ecoPeriod', value))}
                  />
                ))
              : ['', ...summary.regions].map((value) => (
                  <SmallButton
                    key={value || 'all'}
                    label={value || tr('All regions')}
                    selected={region === value}
                    onPress={() => dismiss(() => c.setValue('ecoRegion', value))}
                  />
                ))
          }
        </SlidingSheet>
      )}
    </Frame>
  );
}
