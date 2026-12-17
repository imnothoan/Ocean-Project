import { useState, type ReactNode } from 'react';
import * as Clipboard from 'expo-clipboard';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { tr, uiLocale } from '../../../i18n/messages';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { OceanReport } from '../../../lib/services';
import { FlowSection, useLiveData } from '../live';
import { Frame } from '../components';
import { states } from '../ReportStatus';
import { ReportEvidence } from '../ReportEvidence';
import ReportLocationMap from '../ReportLocationMap';
import { formatCoordinates, parseReportCoordinates } from '../reportLocation';
import { observationLabel } from '../observationDate';

const category = { pollution: 'Pollution', animal: 'Wildlife', recycle: 'Recycling' } as const;

// Same dot colours as the Q-10 list (ReportLists.tsx keeps its map private).
const severityDot: Record<string, string> = {
  Critical: '#A74A45',
  High: '#A74A45',
  Urgent: '#A74A45',
  Moderate: '#FD7B59',
  Low: '#FEC968',
};

function ReviewActions() {
  const { c, data } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  if (!report || !['submitted', 'reviewing'].includes(report.status)) {
    return (
      <View style={s.actions}>
        <Pressable accessibilityRole="button" style={s.secondary} onPress={() => c.go('292:4022')}>
          <Text style={s.secondaryLabel}>{tr('Review queue')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={s.actions}>
      <Pressable
        testID="692:915"
        accessibilityRole="button"
        style={s.secondary}
        onPress={() => c.go('689:426')}
      >
        <Text style={s.secondaryLabel}>{tr('Reject')}</Text>
      </Pressable>
      <Pressable
        testID="692:912"
        accessibilityRole="button"
        style={s.primary}
        onPress={() => c.go('689:327')}
      >
        <Text style={s.primaryLabel}>
          {report.status === 'reviewing' ? tr('Resolve') : tr('Accept')}
        </Text>
      </Pressable>
    </View>
  );
}

// Figma 692:862 · crosshair on a light circle
function GpsIcon() {
  return (
    <Svg width={40} height={40} viewBox="0 0 40 40" fill="none">
      <Circle cx={20} cy={20} r={20} fill={chipBg} />
      <Circle cx={20} cy={20} r={6.5} stroke={accent} strokeWidth={2} />
      <Circle cx={20} cy={20} r={2} fill={accent} />
      <Path
        d="M20 10v4.5M20 25.5V30M10 20h4.5M25.5 20H30"
        stroke={accent}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PhotoIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#9AB0BC" strokeWidth={1.8}>
      <Rect x={3} y={4.5} width={18} height={15} rx={3} />
      <Circle cx={9} cy={10} r={1.8} />
      <Path d="M21 16l-5-5-8.5 8.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function Card({ children, flush = false }: { children: ReactNode; flush?: boolean }) {
  return (
    <View style={s.shadow}>
      <View style={[s.card, !flush && s.cardPad]}>{children}</View>
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <View style={s.rowValue}>{children}</View>
    </View>
  );
}

function StatusPill({ status }: { status: OceanReport['status'] }) {
  const { ink, tint, label } = states[status];
  return (
    <View
      testID={'report-status-' + status}
      accessible
      accessibilityLabel={tr(label)}
      style={[s.pill, { backgroundColor: tint }]}
    >
      <Text style={[s.pillText, { color: ink }]} numberOfLines={1}>
        {tr(label)}
      </Text>
    </View>
  );
}

function Evidence({ report }: { report: OceanReport }) {
  const [photo, setPhoto] = useState(0);
  const photos = report.report_evidence ?? [];
  const index = Math.min(photos.length - 1, photo);
  if (!photos[index]) {
    return (
      <Card flush>
        <View style={s.empty}>
          <PhotoIcon />
          <Text style={s.emptyText}>{tr('No photo evidence')}</Text>
        </View>
      </Card>
    );
  }
  return (
    <Card flush>
      <Text accessibilityRole="header" style={[s.cardTitle, s.flushTitle]}>
        {tr('Field Evidence')}
      </Text>
      <View style={s.mainPhoto}>
        <ReportEvidence path={photos[index].storage_path} />
        <View style={s.pageBadge}>
          <Text style={s.chipText}>
            {tr('Photo {value}', { value: `${index + 1}/${photos.length}` })}
          </Text>
        </View>
      </View>
      {photos.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.thumbs}
        >
          {photos.map((item, i) => (
            <Pressable
              key={item.storage_path}
              accessibilityRole="button"
              accessibilityLabel={tr('Photo {value}', { value: i + 1 })}
              accessibilityState={{ selected: index === i }}
              testID={'review-photo-' + i}
              onPress={() => setPhoto(i)}
              style={[s.thumb, index === i && s.thumbOn]}
            >
              <ReportEvidence path={item.storage_path} thumbnail />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={s.flushEnd} />
      )}
    </Card>
  );
}

function Description({ report }: { report: OceanReport }) {
  const details = report.details;
  const observed = observationLabel(details?.observedAt) || details?.observedOn || '';
  const level = details?.severity;
  const waste = (details?.waste ?? '')
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);
  const created = new Date(report.created_at).toLocaleString(uiLocale());
  return (
    <Card>
      <View style={s.pills}>
        <StatusPill status={report.status} />
        <View style={[s.pill, s.chipBg]}>
          <Text style={s.chipText} numberOfLines={1}>
            {tr(category[report.category])}
          </Text>
        </View>
        {!!level && (
          <View style={[s.pill, s.chipBg]} accessible accessibilityLabel={tr('Severity') + ': ' + tr(level)}>
            <View style={[s.dot, { backgroundColor: severityDot[level] ?? '#9AA9B2' }]} />
            <Text style={s.chipText} numberOfLines={1}>
              {tr(level)}
            </Text>
          </View>
        )}
      </View>
      <View style={s.titleBlock}>
        <Text accessibilityRole="header" style={s.reportTitle}>
          {report.title}
        </Text>
        <Text style={s.small}>
          {tr('Submitted')} · {created}
        </Text>
      </View>
      {!!details?.observation && details.observation !== report.title && (
        <Text selectable style={s.observation}>
          {details.observation}
        </Text>
      )}
      <View>
        {waste.length > 0 && (
          <Row label={tr('Waste type')}>
            <View style={s.wasteChips}>
              {waste.map((item) => (
                <View key={item} style={[s.pill, s.chipBg]}>
                  <Text style={s.chipText}>{tr(item)}</Text>
                </View>
              ))}
            </View>
          </Row>
        )}
        {!!details?.amount && (
          <Row label={tr('Estimated amount')}>
            <Text selectable style={s.value}>
              {details.amount}
            </Text>
          </Row>
        )}
        {!!details?.species && details.species !== report.title && (
          <Row label={tr('Species')}>
            <Text selectable style={s.value}>
              {details.species}
            </Text>
          </Row>
        )}
        {!!observed && (
          <Row label={tr('Observed at')}>
            <Text style={s.value}>{observed}</Text>
          </Row>
        )}
        <Row label={tr('Report ID')}>
          <Text selectable style={s.value}>
            {report.id.slice(0, 8)}
          </Text>
        </Row>
      </View>
    </Card>
  );
}

function Gps({ report }: { report: OceanReport }) {
  const { c } = useLiveData();
  const [copied, setCopied] = useState('');
  const point = parseReportCoordinates(report.location);
  const coordinates = point && formatCoordinates(point);
  return (
    <Card>
      <Text accessibilityRole="header" style={s.cardTitle}>
        {coordinates ? tr('GPS Coordinates') : tr('Location')}
      </Text>
      <View style={s.gps}>
        <GpsIcon />
        <Text selectable style={s.gpsValue}>
          {coordinates || report.location.trim() || tr('No coordinates recorded')}
        </Text>
        {coordinates && (
          <Pressable
            testID="692:866"
            accessibilityRole="button"
            hitSlop={2}
            style={s.copy}
            onPress={() =>
              c.run(async () => {
                if (!(await Clipboard.setStringAsync(coordinates)))
                  throw new Error(tr('Could not copy the coordinates.'));
                setCopied(coordinates);
              })
            }
          >
            <Text accessibilityLiveRegion="polite" style={s.copyText}>
              {copied === coordinates ? tr('Copied') : tr('Copy')}
            </Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
}

function Location({ report }: { report: OceanReport }) {
  const { c } = useLiveData();
  if (!report.location.trim()) return null;
  const point = parseReportCoordinates(report.location);
  return (
    <Card flush>
      <View style={[s.locationHeader, !point && s.flushEnd]}>
        <View style={s.flex}>
          <Text accessibilityRole="header" style={s.cardTitle}>
            {tr('Incident Location')}
          </Text>
          <Text style={s.small}>{tr('Cross-reference terrain & area')}</Text>
        </View>
        <Pressable
          testID="692:841"
          accessibilityRole="button"
          style={s.openMap}
          onPress={() => {
            c.setValue('mapKind', 'report');
            c.go('403:3026');
          }}
        >
          <Text style={s.link}>{tr('Open Map →')}</Text>
        </Pressable>
      </View>
      {point && (
        <View style={s.map}>
          <ReportLocationMap location={report.location} />
        </View>
      )}
    </Card>
  );
}

function Updates({ report }: { report: OceanReport }) {
  const updates = [...(report.report_followups ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
  return (
    <Card>
      <Text accessibilityRole="header" style={s.cardTitle}>
        {tr('Reporter updates')}
      </Text>
      {updates.length ? (
        updates.map((item, i) => (
          <View key={item.created_at + i} style={[s.update, i > 0 && s.updateDivider]}>
            <Text style={s.small}>{new Date(item.created_at).toLocaleString(uiLocale())}</Text>
            {item.evidence_path && (
              <View style={s.updatePhoto}>
                <ReportEvidence path={item.evidence_path} />
              </View>
            )}
            {!!item.note && (
              <Text selectable style={s.observation}>
                {item.note}
              </Text>
            )}
          </View>
        ))
      ) : (
        <Text style={s.muted}>{tr('No follow-up yet.')}</Text>
      )}
    </Card>
  );
}

// Figma 692:816 · Q - 26
export function Q26Screen() {
  const { c, data, loading } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  return (
    <Frame
      toolbar={{ title: 'Report details', backId: '692:903' }}
      id="692:816"
      width={393}
      height={852}
      background={screenBg}
      bottomControls={<ReviewActions />}
    >
      <FlowSection top={128}>
        {report ? (
          <View key={report.id} style={s.stack}>
            <Evidence report={report} />
            <Description report={report} />
            <Gps report={report} />
            <Location report={report} />
            <Updates report={report} />
          </View>
        ) : (
          <Card>
            <Text style={s.muted}>
              {loading ? tr('Loading report…') : tr('Report unavailable.')}
            </Text>
          </Card>
        )}
      </FlowSection>
    </Frame>
  );
}

const screenBg = '#F5F9FB';
const accent = '#006e84';
const ink = '#12303F';
const chipBg = '#E6F4F8';
const label = '#5B7280';
const muted = '#6B8291';
const border = '#E3ECF1';
const rule = '#EEF3F6';
const bold = 'AfacadFlux_700Bold';
const semi = 'AfacadFlux_600SemiBold';
const regular = 'AfacadFlux_400Regular';
const pad = 20;

const s = StyleSheet.create({
  stack: { gap: 16, paddingBottom: 24 },
  flex: { flex: 1 },
  shadow: {
    borderRadius: 16,
    backgroundColor: '#fff',
    shadowColor: ink,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: border,
    borderRadius: 16,
    overflow: 'hidden',
    gap: 16,
  },
  cardPad: { padding: pad },
  flushTitle: { paddingHorizontal: pad, paddingTop: pad },
  flushEnd: { paddingBottom: pad },
  cardTitle: { fontFamily: bold, fontSize: 17, lineHeight: 24, color: ink },
  small: { fontFamily: regular, fontSize: 13, lineHeight: 18, color: muted },
  muted: { fontFamily: regular, fontSize: 14, lineHeight: 20, color: muted },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  emptyText: { flex: 1, fontFamily: regular, fontSize: 14, lineHeight: 20, color: muted },
  mainPhoto: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: chipBg,
  },
  pageBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    height: 28,
    justifyContent: 'center',
    backgroundColor: chipBg,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  thumbs: { gap: 8, paddingHorizontal: pad, paddingBottom: pad },
  thumb: {
    width: 96,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: chipBg,
  },
  thumbOn: { borderWidth: 2, borderColor: accent },
  pills: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  pill: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    paddingHorizontal: 12,
    maxWidth: '100%',
  },
  chipBg: { backgroundColor: chipBg },
  pillText: { fontFamily: semi, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  chipText: { fontFamily: semi, fontSize: 13, lineHeight: 18, color: ink, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  titleBlock: { gap: 6 },
  reportTitle: { fontFamily: bold, fontSize: 20, lineHeight: 28, color: ink },
  observation: { fontFamily: regular, fontSize: 15, lineHeight: 22, color: ink },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: rule,
  },
  rowLabel: { fontFamily: regular, fontSize: 14, lineHeight: 20, color: label },
  rowValue: { flex: 1, alignItems: 'flex-end' },
  value: { fontFamily: semi, fontSize: 15, lineHeight: 20, color: ink, textAlign: 'right' },
  wasteChips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  gps: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gpsValue: { flex: 1, fontFamily: semi, fontSize: 15, lineHeight: 20, color: ink },
  copy: {
    height: 40,
    minWidth: 64,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CFE3EA',
    backgroundColor: '#fff',
  },
  copyText: { fontFamily: semi, fontSize: 14, lineHeight: 20, color: accent },
  link: { fontFamily: semi, fontSize: 14, lineHeight: 20, color: accent },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: pad,
    paddingTop: pad,
  },
  openMap: { minHeight: 44, justifyContent: 'center', paddingLeft: 8, marginTop: -10 },
  map: { height: 200 },
  update: { gap: 8 },
  updateDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: rule, paddingTop: 16 },
  updatePhoto: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: chipBg,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: border,
  },
  primary: {
    flex: 1,
    height: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: accent,
  },
  secondary: {
    flex: 1,
    height: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: accent,
    backgroundColor: '#fff',
  },
  primaryLabel: { fontFamily: semi, fontSize: 16, lineHeight: 22, color: '#fff', textAlign: 'center' },
  secondaryLabel: { fontFamily: semi, fontSize: 16, lineHeight: 22, color: accent, textAlign: 'center' },
});
