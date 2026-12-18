import { tr, trCount, uiLocale } from '../../i18n/messages';
import { noticeDestination, noticeImportant, notificationBody } from './notificationCopy';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useState, type ReactNode } from 'react';
import { FlowSection, ListRow, styles, useLiveData } from './live';
import { markNotificationRead, type OceanReport } from '../../lib/services';
import { states } from './ReportStatus';
import { parseReportCoordinates } from './reportLocation';
import { api } from '../../lib/api';
import { matchesQuery } from './communityView';
import { result } from './workflow';
import { SearchHeader } from './ScreenHeader';
import { noticeTime } from './ReportLists';
import type { VolunteerApplication } from './volunteer';

// ---- Q - 34 (605:523) only: tabs, search and application cards. ----

// Same testIDs and stored values as the choices() binding in volunteer.ts.
const q34Tabs = [
  ['606:626', 'pending'],
  ['606:638', 'approved'],
  ['606:636', 'rejected'],
] as const;

const q34Badge = {
  pending: { label: 'Pending', tint: '#FFF1CD', line: '#FEC968', ink: '#81500B' },
  approved: { label: 'Approved', tint: '#D9F7ED', line: '#76D0C1', ink: '#06654C' },
  rejected: { label: 'Rejected', tint: '#FFE9ED', line: '#F2B8C3', ink: '#992D43' },
} as const;

function Q34SearchIcon({ size = 20, color = '#234d62' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none">
      <Circle cx={10.5} cy={10.5} r={7.25} />
      <Path d="m16 16 5 5" />
    </Svg>
  );
}

function Q34Chevron() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" stroke="#6B8291" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <Path d="m9 5 7 7-7 7" />
    </Svg>
  );
}

function Q34FolderIcon() {
  return (
    <Svg width={40} height={40} viewBox="0 0 24 24" stroke="#9DB4C0" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <Rect x={4} y={3} width={16} height={18} rx={2.5} />
      <Path d="M8 8h8M8 12h8M8 16h5" />
    </Svg>
  );
}

function q34Initial(name: string) {
  const letter = name.replace(/^\[DEMO\]\s*/i, '').match(/\p{L}/u)?.[0];
  return letter ? letter.toLocaleUpperCase(uiLocale()) : '?';
}

function q34When(a: VolunteerApplication) {
  if (a.status === 'pending' || !a.reviewed_at) return noticeTime(a.submitted_at);
  const time = noticeTime(a.reviewed_at);
  return tr(q34Badge[a.status].label) + ' ' + time.charAt(0).toLocaleLowerCase(uiLocale()) + time.slice(1);
}

export function ApplicationFilters() {
  const { c, data } = useLiveData();
  const status = c.values.applicationStatus || 'pending';
  const search = c.values.applicationSearch || '';
  const pending = data.applications.filter((a) => a.status === 'pending').length;
  const label = tr('Search applications');
  return (
    <SearchHeader>
      <View style={q34.tabs} accessibilityRole="tablist">
        {q34Tabs.map(([id, value]) => {
          const on = status === value;
          return (
            <Pressable
              key={value}
              testID={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => c.setValue('applicationStatus', value)}
              style={q34.tab}
            >
              <Text numberOfLines={1} style={[q34.tabText, on && q34.tabTextOn]}>
                {value === 'pending' ? tr('Pending ({length})', { length: pending }) : tr(q34Badge[value].label)}
              </Text>
              <View style={[q34.tabLine, on && q34.tabLineOn]} />
            </Pressable>
          );
        })}
      </View>
      <View style={q34.search}>
        <View style={q34.searchIcon} pointerEvents="none">
          <Q34SearchIcon />
        </View>
        <TextInput
          testID="606:651"
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor="#6B8291"
          value={search}
          onChangeText={(text) => c.setValue('applicationSearch', text)}
          onSubmitEditing={Keyboard.dismiss}
          returnKeyType="search"
          style={q34.searchInput}
        />
        {!!search && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Clear search')}
            onPress={() => c.setValue('applicationSearch', '')}
            style={q34.searchClear}
          >
            <Text style={q34.searchClearText}>×</Text>
          </Pressable>
        )}
      </View>
    </SearchHeader>
  );
}

export function ApplicationQueue() {
  const { c, data, loading } = useLiveData();
  const status = c.values.applicationStatus || 'pending';
  const search = c.values.applicationSearch || '';
  const filtered = data.applications.filter(
    (a) =>
      (status === 'all' || a.status === status) &&
      matchesQuery(search, a.full_name, a.location),
  );
  const searching = !!search.trim();
  return (
    <View style={q34.list}>
      {filtered.map((a) => {
        const badge = q34Badge[a.status];
        const meta = [a.location, q34When(a)].filter(Boolean).join(' • ');
        return (
          <Pressable
            key={a.user_id}
            accessibilityRole="button"
            accessibilityLabel={[a.full_name, tr(badge.label), meta].join(', ')}
            onPress={() => {
              c.setValue('applicantId', a.user_id);
              c.go('614:766');
            }}
            style={({ pressed }) => [q34.card, pressed && q34.pressed]}
          >
            <View style={q34.avatar}>
              <Text style={q34.avatarText}>{q34Initial(a.full_name)}</Text>
            </View>
            <View style={q34.info}>
              <View style={q34.top}>
                <Text numberOfLines={2} style={q34.name}>
                  {a.full_name}
                </Text>
                <View style={[q34.badge, { backgroundColor: badge.tint, borderColor: badge.line }]}>
                  <Text numberOfLines={1} style={[q34.badgeText, { color: badge.ink }]}>
                    {tr(badge.label).toLocaleUpperCase(uiLocale())}
                  </Text>
                </View>
              </View>
              <Text numberOfLines={2} style={q34.meta}>
                {meta}
              </Text>
            </View>
            <Q34Chevron />
          </Pressable>
        );
      })}
      {!filtered.length && (
        <View style={q34.empty}>
          {!loading && (searching ? <Q34SearchIcon size={40} color="#9DB4C0" /> : <Q34FolderIcon />)}
          <Text style={q34.emptyText}>
            {loading
              ? tr('Loading applications…')
              : searching
                ? tr('No matches.')
                : tr('No applications in this view.')}
          </Text>
        </View>
      )}
    </View>
  );
}

const q34 = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E3ECF1',
    marginHorizontal: -20,
  },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  tabText: {
    fontSize: 16,
    lineHeight: 22,
    color: 'rgba(0,0,0,0.6)',
    fontFamily: 'AfacadFlux_400Regular',
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabTextOn: { color: '#006e84', fontFamily: 'AfacadFlux_700Bold' },
  tabLine: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, borderRadius: 2 },
  tabLineOn: { backgroundColor: '#006e84' },
  search: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E3ECF1',
    backgroundColor: '#fff',
    paddingLeft: 16,
    marginTop: 8,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingVertical: 8,
    fontSize: 15,
    color: '#12303F',
    fontFamily: 'AfacadFlux_400Regular',
  },
  searchClear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  searchClearText: { fontSize: 24, color: '#284c60' },
  list: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 12 },
  card: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3ECF1',
    backgroundColor: '#fff',
  },
  pressed: { opacity: 0.75 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E6F4F7',
  },
  avatarText: { fontSize: 24, lineHeight: 30, color: '#006e84', fontFamily: 'AfacadFlux_700Bold' },
  info: { flex: 1, minWidth: 0, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 17,
    lineHeight: 22,
    color: '#12303F',
    fontFamily: 'AfacadFlux_700Bold',
  },
  badge: {
    minHeight: 28,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  badgeText: { fontSize: 13, lineHeight: 16, fontFamily: 'AfacadFlux_600SemiBold' },
  meta: { fontSize: 13, lineHeight: 18, color: '#6B8291', fontFamily: 'AfacadFlux_400Regular' },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
  emptyText: {
    fontSize: 15,
    lineHeight: 20,
    color: '#6B8291',
    textAlign: 'center',
    fontFamily: 'AfacadFlux_400Regular',
  },
});
// ---- Q - 35 (614:766) only: applicant review. Reads applications and reports already loaded for this screen. ----

const q35Ink = '#12303F';
const q35Label = '#5B7280';
const q35Accent = '#006e84';
const q35Teal = '#43C4D6';
const q35Border = '#E3ECF1';
const q35Bold = 'AfacadFlux_700Bold';
const q35Semi = 'AfacadFlux_600SemiBold';
const q35Regular = 'AfacadFlux_400Regular';

// Whole years from the stored YYYY-MM-DD date, compared on the phone's calendar day.
function q35Age(birth: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(birth);
  if (!m) return null;
  const now = new Date();
  const [y, mo, d] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  const [by, bm, bd] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return y - by - (mo < bm || (mo === bm && d < bd) ? 1 : 0);
}

// The five Figma axes. Every other waste choice is counted under "Mixed & Other".
const q35Axes = ['Plastic', 'Fishing gear', 'Glass', 'Metal', 'Mixed & Other'] as const;

function q35Waste(reports: OceanReport[]) {
  const counts = q35Axes.map(() => 0);
  for (const r of reports) {
    for (const raw of (r.details?.waste || '').split('|')) {
      const item = raw.trim();
      if (!item) continue;
      const axis = q35Axes.indexOf(item as (typeof q35Axes)[number]);
      counts[axis >= 0 && axis < 4 ? axis : 4] += 1;
    }
  }
  return counts;
}

function Q35Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={q35.shadow}>
      <View style={q35.card}>
        {!!title && (
          <Text accessibilityRole="header" style={q35.cardTitle}>
            {title}
          </Text>
        )}
        {children}
      </View>
    </View>
  );
}

function Q35Icon({ d, color }: { d: string; color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

const q35Icons = {
  calendar: 'M4 6.5h16V20H4zM4 10.5h16M8 3.5v4M16 3.5v4',
  phone:
    'M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.1 6.1l1.3-2 4 1.5v3A2 2 0 0 1 18.5 19.5 15 15 0 0 1 4.5 5.5a2 2 0 0 1 2.1-2z',
  mail: 'M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5',
  pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2',
};

function Q35Line({ icon, text, color = '#6B8291' }: { icon: keyof typeof q35Icons; text: string; color?: string }) {
  return (
    <View style={q35.line}>
      <Q35Icon d={q35Icons[icon]} color={color} />
      <Text style={q35.lineText}>{text}</Text>
    </View>
  );
}

function Q35Check({ ok, title, detail }: { ok: boolean; title: string; detail: string }) {
  return (
    <View style={[q35.check, ok ? q35.checkOk : q35.checkWarn]}>
      <Svg width={30} height={30} viewBox="0 0 30 30" fill="none">
        <Circle cx={15} cy={15} r={15} fill={ok ? '#D9F7ED' : '#FFF1CD'} />
        <Path
          d={ok ? 'M9.5 15.5l3.5 3.5 7.5-7.5' : 'M15 9v7.5M15 20.5h.01'}
          stroke={ok ? '#06654C' : '#81500B'}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <View style={q35.flex}>
        <Text style={q35.checkTitle}>{title}</Text>
        <Text style={q35.label}>{detail}</Text>
      </View>
    </View>
  );
}

function Q35Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={q35.stat}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[q35.statValue, { color }]}>
        {value}
      </Text>
      <Text numberOfLines={2} style={q35.statLabel}>
        {label}
      </Text>
    </View>
  );
}

function Q35Statistics({ reports }: { reports: OceanReport[] }) {
  const resolved = reports.filter((r) => r.status === 'resolved').length;
  const rejected = reports.filter((r) => r.status === 'rejected').length;
  const pending = reports.length - resolved - rejected;
  const decided = resolved + rejected;
  const latest = reports.reduce((a, r) => (r.created_at > a ? r.created_at : a), reports[0].created_at);
  const parts = [
    { n: resolved, label: tr('Approved'), color: '#76D0C1' },
    { n: pending, label: tr('Pending'), color: '#FEC968' },
    { n: rejected, label: tr('Rejected'), color: '#F28B82' },
  ];
  return (
    <Q35Card title={tr('Report statistics')}>
      <View style={q35.stats}>
        <Q35Stat value={String(reports.length)} label={tr('Total sent')} color="#0186A8" />
        <Q35Stat value={decided ? Math.round((resolved / decided) * 100) + '%' : '—'} label={tr('Accuracy')} color="#1B9E86" />
        <Q35Stat value={noticeTime(latest)} label={tr('Last report')} color={q35Accent} />
      </View>
      <View style={q35.bar} accessible accessibilityLabel={parts.map((p) => p.n + ' ' + p.label).join(', ')}>
        {parts.map((p) => (p.n ? <View key={p.color} style={{ flex: p.n, backgroundColor: p.color }} /> : null))}
      </View>
      <View style={q35.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {parts.map((p) => (
          <View key={p.color} style={q35.legendItem}>
            <View style={[q35.dot, { backgroundColor: p.color }]} />
            <Text style={q35.label}>
              {p.n} {p.label}
            </Text>
          </View>
        ))}
      </View>
    </Q35Card>
  );
}

// One colour per waste axis; each is at least 3:1 against white.
const q35AxisColors = ['#2F7DB8', '#1E9483', '#5E9A3A', '#8668B0', '#C46A3C'];

// Five axes clockwise from the top, as in Figma: Plastic, Fishing gear, Glass, Metal, Mixed & Other.
// Square, as wide as the card; the outer ring is the largest of the five counts.
function Q35Radar({ counts }: { counts: number[] }) {
  const [size, setSize] = useState(0);
  const total = counts.reduce((a, n) => a + n, 0);
  const max = Math.max(...counts);
  const names = q35Axes.map((name) => tr(name));
  const c = size / 2;
  const r = c - 8;
  const at = (i: number, radius: number) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return { x: c + radius * Math.cos(angle), y: c + radius * Math.sin(angle) };
  };
  const join = (ps: { x: number; y: number }[]) => ps.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
  const points = counts.map((n, i) => at(i, (r * n) / max));
  return (
    <View>
      <View style={q35.radarBox} onLayout={(e) => setSize(Math.floor(e.nativeEvent.layout.width))}>
        {size > 0 && (
          <Svg
            width={size}
            height={size}
            accessibilityRole="image"
            accessibilityLabel={names.map((name, i) => name + ': ' + counts[i]).join(', ')}
          >
            {[1, 2, 3, 4].map((k) => (
              <Polygon key={k} points={join(q35Axes.map((_, i) => at(i, (r * k) / 4)))} fill="none" stroke={q35Border} strokeWidth={1} />
            ))}
            {q35Axes.map((_, i) => {
              const end = at(i, r);
              return <Line key={i} x1={c} y1={c} x2={end.x} y2={end.y} stroke={q35Border} strokeWidth={1} />;
            })}
            <Polygon points={join(points)} fill="#26A9BF" fillOpacity={0.2} stroke="#26A9BF" strokeWidth={2} strokeLinejoin="round" />
            {q35Axes.map((_, i) => {
              const end = at(i, r);
              return <Circle key={'axis' + i} cx={end.x} cy={end.y} r={5} fill={q35AxisColors[i]} />;
            })}
            {points.map((p, i) => (
              <Circle key={'point' + i} cx={p.x} cy={p.y} r={3} fill={q35Accent} stroke="#fff" strokeWidth={2} />
            ))}
          </Svg>
        )}
      </View>
      <View style={q35.legendGrid} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {names.map((name, i) => (
          <View key={name} style={q35.legendCell}>
            <View style={[q35.legendDot, { backgroundColor: q35AxisColors[i] }]} />
            <View style={q35.flex}>
              <Text style={q35.legendName}>{name}</Text>
              <Text style={q35.legendValue}>
                {counts[i]} · {Math.round((counts[i] / total) * 100)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Q35ReportCard({ report }: { report: OceanReport }) {
  const state = states[report.status];
  const place = report.details?.locationName?.trim() || report.title;
  const observation = report.details?.observation?.trim();
  const description = observation && observation !== place ? observation : report.title !== place ? report.title : '';
  const files = report.report_evidence?.length ?? 0;
  return (
    <View style={q35.report}>
      <View style={q35.reportTop}>
        <View style={[q35.pill, { backgroundColor: state.tint }]}>
          <Text numberOfLines={1} style={[q35.pillText, { color: state.ink }]}>
            {tr(state.label)}
          </Text>
        </View>
        <Text numberOfLines={1} style={q35.label}>
          {noticeTime(report.created_at)}
        </Text>
      </View>
      <Text numberOfLines={1} style={q35.reportPlace}>
        {place}
      </Text>
      {!!description && (
        <Text numberOfLines={2} style={q35.reportText}>
          {description}
        </Text>
      )}
      <View style={q35.reportFoot}>
        {!!parseReportCoordinates(report.location) && (
          <View style={q35.footItem}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#1B9E86" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 12.5l4.5 4.5L19 7.5" />
            </Svg>
            <Text style={[q35.footText, { color: '#1B7F6C' }]}>{tr('Valid GPS')}</Text>
          </View>
        )}
        <View style={q35.footItem}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={q35Label} strokeWidth={2}>
            <Rect x={3} y={4.5} width={18} height={15} rx={3} />
            <Path d="M21 16l-5-5-8.5 8.5" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          <Text style={q35.footText}>{trCount(files, '{count} attachment', '{count} attachments')}</Text>
        </View>
      </View>
    </View>
  );
}

export function ApplicantDetail() {
  const { c, data, loading } = useLiveData();
  const a = data.applications.find((row) => row.user_id === c.values.applicantId);
  if (!a)
    return (
      <FlowSection top={137}>
        <Q35Card>
          <Text style={q35.label}>{loading ? tr('Loading application…') : tr('Select a volunteer application.')}</Text>
        </Q35Card>
      </FlowSection>
    );
  const reports = data.reports
    .filter((r) => r.owner_id === a.user_id)
    .sort((x, y) => (x.created_at < y.created_at ? 1 : x.created_at > y.created_at ? -1 : 0));
  const resolved = reports.filter((r) => r.status === 'resolved').length;
  const age = q35Age(a.birth_date);
  const waste = q35Waste(reports);
  return (
    <FlowSection top={137}>
      <View style={q35.stack}>
        <Q35Card>
          <View style={q35.profile}>
            <View style={q35.avatarRing}>
              <View style={q35.avatar}>
                <Text style={q35.avatarText}>{q34Initial(a.full_name)}</Text>
              </View>
            </View>
            <View style={[q35.flex, q35.lines]}>
              <Text numberOfLines={2} style={q35.name}>
                {a.full_name}
              </Text>
              {age !== null && <Q35Line icon="calendar" color={q35Accent} text={tr('{age} years old', { age })} />}
              {!!a.phone.trim() && <Q35Line icon="phone" text={a.phone} />}
              <Q35Line icon="pin" text={a.location} />
              <Q35Line icon="mail" text={a.email} />
            </View>
          </View>
        </Q35Card>

        <Q35Card title={tr('System verification')}>
          <Q35Check
            ok={age !== null && age >= 18}
            title={age !== null && age >= 18 ? tr('Age requirement met (18+)') : tr('Age requirement not met (18+)')}
            detail={age !== null ? tr('Age {age} from date of birth', { age }) : a.birth_date}
          />
          <Q35Check
            ok={resolved >= 3}
            title={resolved >= 3 ? tr('Report requirement met (3+)') : tr('Report requirement not met (3+)')}
            detail={tr('{count} resolved reports', { count: resolved })}
          />
        </Q35Card>

        <Q35Card title={tr('Motivation')}>
          <View style={q35.quote}>
            <View style={q35.quoteBar} />
            <Text style={q35.quoteText}>{a.motivation}</Text>
          </View>
          <View style={q35.chip}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={q35Accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d={q35Icons.clock} />
            </Svg>
            <Text style={q35.chipText}>{tr('Commitment: {hours}', { hours: tr(a.hours) })}</Text>
          </View>
        </Q35Card>

        {reports.length ? (
          <>
            <Q35Statistics reports={reports} />
            <Q35Card title={tr('Waste type distribution')}>
              {waste.some(Boolean) ? (
                <Q35Radar counts={waste} />
              ) : (
                <Text style={q35.label}>{tr('No waste types recorded.')}</Text>
              )}
            </Q35Card>
            <Q35Card title={tr('Recent reports')}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={q35.rail} contentContainerStyle={q35.railContent}>
                {reports.slice(0, 5).map((r) => (
                  <Q35ReportCard key={r.id} report={r} />
                ))}
              </ScrollView>
            </Q35Card>
          </>
        ) : (
          <Q35Card title={tr('Report statistics')}>
            <View style={q35.empty}>
              <Q34FolderIcon />
              <Text style={q35.label}>{tr('No reports yet')}</Text>
            </View>
          </Q35Card>
        )}
      </View>
    </FlowSection>
  );
}

// Sticky approve / reject bar. Only the existing PATCH decides; the server writes status and the notice.
export function ApplicantActions() {
  const { c, data } = useLiveData();
  const a = data.applications.find((row) => row.user_id === c.values.applicantId);
  if (!a || a.status !== 'pending') return null;
  const id = a.user_id;
  function decide(status: 'approved' | 'rejected') {
    c.run(async () => {
      try {
        result(await api.patch(`/api/volunteers/applications/${id}`, { status }));
      } catch (e) {
        // Someone else may have decided first: reload so the screen shows the stored decision.
        c.refresh('volunteer');
        throw e;
      }
      c.refresh('volunteer');
      c.go('605:523');
    }, true);
  }
  return (
    <View style={q35.actions}>
      <Pressable accessibilityRole="button" onPress={() => decide('rejected')} style={({ pressed }) => [q35.reject, pressed && q34.pressed]}>
        <Text numberOfLines={2} style={q35.rejectText}>
          {tr('Reject application')}
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => decide('approved')} style={({ pressed }) => [q35.approve, pressed && q34.pressed]}>
        <Text numberOfLines={2} style={q35.approveText}>
          {tr('Approve application')}
        </Text>
      </Pressable>
    </View>
  );
}

const q35 = StyleSheet.create({
  stack: { gap: 16, paddingBottom: 24 },
  flex: { flex: 1, minWidth: 0 },
  shadow: {
    borderRadius: 16,
    backgroundColor: '#fff',
    shadowColor: q35Ink,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: q35Border,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 20,
    gap: 16,
  },
  cardTitle: { fontFamily: q35Semi, fontSize: 17, lineHeight: 24, color: q35Ink },
  label: { fontFamily: q35Regular, fontSize: 14, lineHeight: 20, color: q35Label },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarRing: { padding: 3, borderRadius: 50, borderWidth: 3, borderColor: '#BDE7F0', backgroundColor: '#fff' },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E6F6FA',
  },
  avatarText: { fontSize: 28, lineHeight: 34, color: q35Accent, fontFamily: q35Bold },
  name: { fontFamily: q35Bold, fontSize: 20, lineHeight: 26, color: q35Ink },
  lines: { gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineText: { flex: 1, minWidth: 0, fontFamily: q35Regular, fontSize: 15, lineHeight: 21, color: q35Label },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1 },
  checkOk: { backgroundColor: '#F3FCFE', borderColor: 'rgba(67,196,214,0.3)' },
  checkWarn: { backgroundColor: '#FFFAEE', borderColor: '#FEC968' },
  checkTitle: { fontFamily: q35Semi, fontSize: 15, lineHeight: 21, color: q35Ink },
  quote: { flexDirection: 'row', borderRadius: 8, overflow: 'hidden', backgroundColor: '#F7F7F7' },
  quoteBar: { width: 4, backgroundColor: q35Teal },
  quoteText: {
    flex: 1,
    padding: 14,
    fontFamily: q35Regular,
    fontSize: 15,
    lineHeight: 22,
    color: q35Ink,
  },
  chip: {
    alignSelf: 'flex-start',
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: '#E5F6F8',
  },
  chipText: { fontFamily: q35Semi, fontSize: 14, lineHeight: 20, color: q35Accent },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#F7F7F7',
  },
  statValue: { fontFamily: q35Bold, fontSize: 20, lineHeight: 26, textAlign: 'center' },
  statLabel: { fontFamily: q35Regular, fontSize: 13, lineHeight: 18, color: q35Label, textAlign: 'center' },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: '#EEF3F6' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: -6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  radarBox: { width: '100%', alignItems: 'center' },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 16, rowGap: 12 },
  legendCell: { width: '50%', flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingRight: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  legendName: { fontFamily: q35Regular, fontSize: 14, lineHeight: 20, color: q35Ink },
  legendValue: { fontFamily: q35Regular, fontSize: 13, lineHeight: 18, color: '#6B8291' },
  rail: { marginHorizontal: -20 },
  railContent: { gap: 12, paddingHorizontal: 20 },
  report: {
    width: 248,
    gap: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: q35Border,
    backgroundColor: '#fff',
  },
  reportTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pill: { flexShrink: 1, minHeight: 24, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12 },
  pillText: { fontFamily: q35Semi, fontSize: 13, lineHeight: 16 },
  reportPlace: { fontFamily: q35Semi, fontSize: 15, lineHeight: 21, color: q35Ink },
  reportText: { fontFamily: q35Regular, fontSize: 14, lineHeight: 20, color: '#284C60' },
  reportFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 'auto' },
  footItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footText: { fontFamily: q35Regular, fontSize: 13, lineHeight: 18, color: q35Label },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: q35Border,
  },
  approve: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: q35Accent,
  },
  reject: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#992D43',
    backgroundColor: '#fff',
  },
  approveText: { fontFamily: q35Semi, fontSize: 16, lineHeight: 22, color: '#fff', textAlign: 'center' },
  rejectText: { fontFamily: q35Semi, fontSize: 16, lineHeight: 22, color: '#992D43', textAlign: 'center' },
});
export function NoticeFeed() {
  const { c, data, loading } = useLiveData();
  const mine = data.applications.find((a) => a.user_id === c.user?.id);
  const filter = c.values.noticeFilter || 'All';
  const approved = mine?.status === 'approved';
  const openApplication = () =>
    c.go(!mine ? '1335:4001' : approved ? '1335:4216' : '1335:4104');
  const rows = data.notifications.filter((n) =>
    filter === 'Unread'
      ? !n.read_at
      : filter === 'Important'
        ? noticeImportant(n)
        : true,
  );
  return (
    <FlowSection top={172}>
      {loading && c.user && !mine ? (
        <Text style={styles.body}>{tr('Loading your application…')}</Text>
      ) : (
        <ListRow
          title={
            approved
              ? tr('Volunteer training')
              : mine
                ? tr('My volunteer application')
                : tr('Become a volunteer')
          }
          description={
            approved
              ? tr('{lessons} of 3 lessons completed', { lessons: mine.lessons })
              : tr(mine?.status || 'Check eligibility and apply to protect the coast.')
          }
          onPress={openApplication}
        />
      )}
      {rows.map((n) => (
        <ListRow
          key={n.id}
          title={tr(n.title)}
          description={notificationBody(n) + ' · ' + new Date(n.created_at).toLocaleDateString(uiLocale())}
          onPress={() =>
            c.run(async () => {
              if (!n.read_at) {
                result(await markNotificationRead(n.id));
                c.refresh('inbox');
              }
              c.setValue('notificationId', n.id);
              c.setValue('reportId', n.report_id || '');
              c.go(noticeDestination(n, mine));
            }, true)
          }
        />
      ))}
      {!rows.length && (
        <Text style={styles.body}>{loading ? tr('Loading…') : tr('No notifications to display.')}</Text>
      )}
    </FlowSection>
  );
}
