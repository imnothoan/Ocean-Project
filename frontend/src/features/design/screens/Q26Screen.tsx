import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { tr, uiLocale } from '../../../i18n/messages';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { OceanReport } from '../../../lib/services';
import { FlowSection, styles, useLiveData } from '../live';
import { Frame } from '../components';
import { StatusBadge } from '../ReportStatus';
import { ReportEvidence } from '../ReportEvidence';
import ReportLocationMap from '../ReportLocationMap';
import { formatCoordinates, parseReportCoordinates } from '../reportLocation';
import { observationLabel } from '../observationDate';

const category = { pollution: 'Pollution', animal: 'Wildlife', recycle: 'Recycling' } as const;

function ReviewActions() {
  const { c, data } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  if (!report || !['submitted', 'reviewing'].includes(report.status)) {
    return (
      <View style={s.actions}>
        <Pressable accessibilityRole="button" style={s.secondary} onPress={() => c.go('292:4022')}>
          <Text style={s.label}>{tr('Review queue')}</Text>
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
        <Text style={s.label}>{tr('Reject')}</Text>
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
function Details({ report }: { report: OceanReport }) {
  const { c } = useLiveData();
  const [photo, setPhoto] = useState(0);
  const [copied, setCopied] = useState('');
  const point = parseReportCoordinates(report.location);
  const coordinates = point && formatCoordinates(point);
  const details = report.details;
  const observed = observationLabel(details?.observedAt);
  const photos = report.report_evidence ?? [];
  const updates = [...(report.report_followups ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
  const index = Math.min(photos.length - 1, photo);
  const created = new Date(report.created_at).toLocaleString(uiLocale());
  return (
    <>
      <View style={s.summary}>
        <StatusBadge status={report.status} />
        <Text accessibilityRole="header" style={s.name}>
          {report.title}
        </Text>
        <Text style={styles.title}>
          {[tr(category[report.category]), tr(details?.severity || '')].filter(Boolean).join(' · ')}
        </Text>
        {!!details?.observation && details.observation !== report.title && (
          <Text selectable style={styles.body}>
            {details.observation}
          </Text>
        )}
        {!!details?.species && details.species !== report.title && (
          <Text style={styles.body}>
            {tr('Species')} · {details.species}
          </Text>
        )}
        {!!details?.waste && (
          <Text style={styles.body}>
            {tr('Waste type')} ·{' '}
            {details.waste
              .split('|')
              .map((item) => tr(item))
              .join(', ')}
          </Text>
        )}
        {!!details?.amount && (
          <Text style={styles.body}>
            {tr('Estimated amount')} · {details.amount}
          </Text>
        )}
        {!!observed && (
          <Text style={styles.body}>
            {tr('Observed at')} · {observed}
          </Text>
        )}
        <Text style={styles.body}>
          {tr('Submitted')} · {created}
        </Text>
        <Text selectable style={s.reference}>
          {tr('Report ID')} · {report.id}
        </Text>
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        {tr('Field Evidence')}
      </Text>
      {photos[index] ? (
        <>
          <View style={s.photo}>
            <ReportEvidence path={photos[index].storage_path} />
          </View>
          {photos.length > 1 && (
            <View style={styles.actions}>
              {photos.map((item, i) => (
                <Pressable
                  key={item.storage_path}
                  accessibilityRole="button"
                  testID={'review-photo-' + i}
                  accessibilityState={{ selected: index === i }}
                  onPress={() => setPhoto(i)}
                  style={[s.choice, index === i && s.primaryColor]}
                >
                  <Text style={index === i ? s.primaryLabel : s.label}>
                    {tr('Photo {value}', { value: i + 1 })}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : (
        <Text style={styles.body}>{tr('No photo evidence')}</Text>
      )}
      <Text accessibilityRole="header" style={styles.heading}>
        {tr('Incident Location')}
      </Text>
      <View style={styles.row}>
        {coordinates && (
          <View style={s.map}>
            <ReportLocationMap location={report.location} />
          </View>
        )}
        <Text style={styles.title} selectable>
          {coordinates || report.location || tr('No coordinates recorded')}
        </Text>
        <View style={styles.actions}>
          {coordinates && (
            <Pressable
              testID="692:866"
              accessibilityRole="button"
              style={s.choice}
              onPress={() =>
                c.run(async () => {
                  if (!(await Clipboard.setStringAsync(coordinates)))
                    throw new Error(tr('Could not copy the coordinates.'));
                  setCopied(coordinates);
                })
              }
            >
              <Text accessibilityLiveRegion="polite" style={s.label}>
                {copied === coordinates ? tr('Copied') : tr('Copy')}
              </Text>
            </Pressable>
          )}
          {!!report.location.trim() && (
            <Pressable
              testID="692:841"
              accessibilityRole="button"
              style={s.choice}
              onPress={() => {
                c.setValue('mapKind', 'report');
                c.go('403:3026');
              }}
            >
              <Text style={s.label}>{tr('Directions')}</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        {tr('Reporter updates')}
      </Text>
      {updates.length ? (
        updates.map((item, i) => (
          <View key={item.created_at + i} style={styles.row}>
            <Text style={styles.body}>{new Date(item.created_at).toLocaleString(uiLocale())}</Text>
            {item.evidence_path && (
              <View style={s.photo}>
                <ReportEvidence path={item.evidence_path} />
              </View>
            )}
            {!!item.note && (
              <Text selectable style={styles.title}>
                {item.note}
              </Text>
            )}
          </View>
        ))
      ) : (
        <Text style={styles.body}>{tr('No follow-up yet.')}</Text>
      )}
    </>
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
      background="#fff"
      bottomControls={<ReviewActions />}
    >
      <FlowSection top={128}>
        {report ? (
          <Details report={report} key={report.id} />
        ) : (
          <Text style={styles.body}>
            {loading ? tr('Loading report…') : tr('Report unavailable.')}
          </Text>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  summary: { backgroundColor: '#edf7fa', borderRadius: 18, padding: 16, gap: 9 },
  name: { fontFamily: 'AfacadFlux_700Bold', fontSize: 23, lineHeight: 27, color: '#133d50' },
  reference: { ...styles.body, borderTopWidth: 1, borderColor: '#c8e0ea', paddingTop: 9 },
  photo: {
    width: '100%',
    aspectRatio: 1.55,
    borderRadius: 15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8f3f6',
  },
  map: { height: 180, borderRadius: 12, overflow: 'hidden' },
  choice: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#e4f5f9',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#c9d5de',
  },
  primary: {
    flex: 1,
    minHeight: 48,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#006e84',
  },
  primaryColor: { backgroundColor: '#006e84' },
  secondary: {
    flex: 1,
    minHeight: 48,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#6f9dac',
  },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#08647b', textAlign: 'center' },
  primaryLabel: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 17,
    color: '#fff',
    textAlign: 'center',
  },
});
