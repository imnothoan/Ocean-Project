import { ActivityRow, Figure, IncidentMap, MapLegend, QueueCount, QueueItem, RangeSwitch, T, TrendChart, TrendTotal, useTrendRange } from '../AdminOverview';
import { CityChip } from '../AdminCitySheet';
import { useLiveData } from '../live';
import { Artwork, Frame, Link, Surface } from '../components';
import { tr } from '../../../i18n/messages';

// Figma 692:477 · Q - 36. Coordinates are Figma's "Frame 14" positions shifted by (21, 64).
// Live figures come from GET /api/impact/admin-overview?city= (scope adminOverview).
// The incident map is taller than in Figma (400 instead of 215) so it can be panned and
// zoomed comfortably; everything below it moves down by the same 185.
const card = { fill: '#ffffff', radius: 12, stroke: [0.5, '#00000033'] as [number, string] };
const rule = '#00000014';
const muted = '#222222b3';

export function Q36Screen() {
  const { data } = useLiveData();
  const [range, setRange] = useTrendRange();
  const trend = data.adminOverview?.trend[range];
  return (
    <Frame toolbar={{ title: 'Overview', backId: '737:1129' }} id="692:477" width={393.0} height={1980} background={"#ffffff"}>
      <Surface node="737:943" box={[21, 64, 348, 1916]} fill={"#ffffff"} />

      {/* Place chip (737:981: frame 737:982, icon 737:985, label 737:984). It widens for long names. */}
      <Artwork node="737:981" box={[21, 127, 347, 27]} content={<CityChip />} />

      {/* Headline cards */}
      <Surface node="737:947" box={[21, 170, 168.54, 111]} {...card} />
      <Surface node="737:955" box={[199.46, 170, 168.54, 111]} {...card} />
      <Surface node="737:945" box={[21, 290, 168.54, 111]} {...card} />
      <Surface node="737:963" box={[199.46, 290, 168.54, 111]} {...card} />

      <Artwork node="737:949" box={[34.88, 179, 105, 38]} content={<T size={14} bold color={muted} lines={2}>{tr('New Reports Today')}</T>} />
      <Artwork node="737:950" box={[34.88, 216, 145, 37]} content={<Figure kind="reports" part="value" />} />
      <Artwork node="737:951" box={[34.88, 252, 148.71, 16]} content={<Figure kind="reports" part="caption" />} />
      <Artwork node="737:952" box={[145.92, 181, 29.74, 30]} source={require('../../../../assets/figma/mobile/q36-reports-icon.svg')} />

      <Artwork node="737:958" box={[216.31, 179, 105, 38]} content={<T size={14} bold color={muted} lines={2}>{tr('Urgent Incidents')}</T>} />
      <Artwork node="737:959" box={[216.31, 216, 145, 37]} content={<Figure kind="urgent" part="value" />} />
      <Artwork node="737:960" box={[216.31, 252, 148.71, 16]} content={<Figure kind="urgent" part="caption" />} />
      <Surface node="737:961" box={[327.35, 181, 29.74, 30]} fill="#dc674d99" radius={5} stroke={[1, '#dc674d']} />
      <Artwork node="737:962" box={[333.26, 188.03, 17.74, 16.09]} source={require('../../../../assets/figma/mobile/q36-urgent-icon.svg')} />

      <Artwork node="737:965" box={[34.88, 299, 105, 38]} content={<T size={14} bold color={muted} lines={2}>{tr('Active Cleanup Events')}</T>} />
      <Artwork node="737:966" box={[34.88, 336, 145, 37]} content={<Figure kind="events" part="value" />} />
      <Artwork node="737:967" box={[34.88, 372, 148.71, 16]} content={<Figure kind="events" part="caption" />} />
      <Surface node="737:968" box={[145.92, 301, 29.74, 30]} fill="#fec968b3" radius={5} stroke={[1, '#fec96899']} />
      <Artwork node="737:969" box={[152.83, 308.03, 15.93, 15.93]} source={require('../../../../assets/figma/mobile/q36-events-icon.svg')} />

      <Artwork node="737:971" box={[216.31, 299, 105, 38]} content={<T size={14} bold color={muted} lines={2}>{tr('Waste Processed')}</T>} />
      <Artwork node="737:972" box={[216.31, 336, 145, 37]} content={<Figure kind="waste" part="value" />} />
      <Artwork node="737:973" box={[216.31, 372, 148.71, 16]} content={<Figure kind="waste" part="caption" />} />
      <Surface node="737:974" box={[327.35, 301, 29.74, 30]} fill="#43c4d6b3" radius={5} stroke={[1, '#43c4d6']} />
      <Artwork node="737:975" box={[335.26, 308.03, 12.84, 16.06]} source={require('../../../../assets/figma/mobile/q36-waste-icon.svg')} />

      {/* Incident map */}
      <Surface node="737:977" box={[21, 420, 347, 499]} {...card} />
      <Artwork node="737:979" box={[34.88, 432, 200, 24]} content={<T size={18} bold>{tr('Incident Map')}</T>} />
      <Artwork node="737:980" box={[33.89, 454, 300, 16]} content={<T size={12} lines={1}>{tr('Citywide incident overview')}</T>} />
      <Surface node="737:988" box={[29, 481, 331, 400]} fill="#e8f4f7" radius={10} stroke={[0.5, '#00000033']} />
      <Artwork node="737:987" box={[29, 481, 331, 400]} radius={10} content={<IncidentMap />} />
      <Artwork node="737:1002" box={[34, 890, 330, 17]} content={<MapLegend />} />

      {/* Action needed */}
      <Surface node="737:1088" box={[21, 938, 347, 373]} {...card} />
      <Artwork node="737:1122" box={[34, 951.88, 200, 25.63]} content={<T size={18} bold>{tr('Action Needed')}</T>} />
      <Artwork node="737:1123" box={[34, 975.37, 240, 17.08]} content={<T size={12} lines={1}>{tr('Urgent reports requiring review')}</T>} />
      <Artwork node="737:1124" box={[268, 955.09, 90, 17.08]} content={<T size={12} bold color="#0186a8" align="right">{tr('View All →')}</T>} />
      <Surface node="737:1117" box={[21, 1006, 347, 37]} fill="#fef2f2" stroke={[1, '#ffdbdb']} />
      <Artwork node="737:1119" box={[34, 1021, 6, 6]} source={require('../../../../assets/figma/mobile/q36-queue-dot.svg')} />
      <Artwork node="737:1118" box={[47, 1016, 200, 16]} content={<T size={12} lines={1}>{tr('Urgent review queue')}</T>} />
      <Artwork node="737:1120" box={[248, 1016, 110, 16]} content={<QueueCount />} />
      <Artwork node="737:1103" box={[34, 1051, 324, 100]} content={<QueueItem index={0} />} />
      <Surface node="737:1104" box={[21, 1156, 347, 0.5]} fill={rule} />
      <Artwork node="737:1090" box={[34, 1161, 324, 100]} content={<QueueItem index={1} />} />
      <Surface node="737:1091" box={[21, 1267, 347, 0.5]} fill={rule} />
      <Artwork node="737:1089" box={[21, 1277.9, 347, 22]} content={<T size={16} bold color="#0186a8" align="center">{tr('View All Pending Reports →')}</T>} />
      <Link node="737:1121" box={[268, 949, 100, 30]} to="292:4022" label="View all urgent reports" />
      <Link node="737:1089" box={[21, 1273, 347, 32]} to="292:4022" label="View all pending reports" />

      {/* Report volume trend */}
      <Surface node="737:1042" box={[21, 1330, 347, 267]} {...card} />
      <Artwork node="737:1075" box={[33, 1346, 220, 24]} content={<T size={18} bold lines={1}>{tr('Pollution Trends')}</T>} />
      <Artwork node="737:1076" box={[34, 1367.49, 220, 16]} content={<T size={12} lines={1}>{tr('Report volume over time')}</T>} />
      <Artwork node="737:1077" box={[261, 1352.12, 96, 27]} content={<RangeSwitch range={range} onChange={setRange} />} />
      <Artwork node="737:1084" box={[34, 1395.12, 300, 32]} content={<TrendTotal trend={trend} />} />
      <Artwork node="737:1043" box={[34, 1437.12, 330, 131]} content={<TrendChart trend={trend} range={range} />} />

      {/* Recent activity. "View All" and "View Activity Log" stay hidden until an activity log screen exists. */}
      <Surface node="737:1010" box={[21, 1616, 347, 320]} {...card} />
      <Artwork node="737:1038" box={[34, 1633, 220, 24]} content={<T size={18} bold>{tr('Recent Activity')}</T>} />
      <Artwork node="737:1039" box={[34, 1655.49, 240, 16]} content={<T size={12} lines={1}>{tr('Latest operational updates')}</T>} />
      <Artwork node="737:1029" box={[34, 1689, 320, 56]} content={<ActivityRow index={0} />} />
      <Surface node="737:1014" box={[22, 1749, 347, 0.5]} fill={rule} />
      <Artwork node="737:1022" box={[34, 1757, 320, 56]} content={<ActivityRow index={1} />} />
      <Surface node="737:1012" box={[21, 1818, 347, 0.5]} fill={rule} />
      <Artwork node="737:1015" box={[34, 1826, 320, 60]} content={<ActivityRow index={2} />} />
      <Surface node="737:1013" box={[21, 1892, 347, 0.5]} fill={rule} />

      {/* Whole headline cards open their detail lists; Waste Processed keeps the Waste collected route. */}
      <Link node="737:948" box={[21, 170, 168.54, 111]} to="292:4022" label="New reports today" />
      <Link node="737:957" box={[199.46, 170, 168.54, 111]} to="292:4022" label="Urgent incidents" />
      <Link node="737:964" box={[21, 290, 168.54, 111]} to="258:426" label="Active cleanup events" />
      <Link node="737:970" box={[199.46, 290, 168.54, 111]} to="292:4198" label="Waste collected" />
    </Frame>
  );
}
