import { tr } from '../../../i18n/messages';
import { observedDate } from '../observationDate';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { supabase } from '../../../lib/supabase';
import { Frame } from '../components';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { formatCoordinates, parseReportCoordinates } from '../reportLocation';
import { periodLabel, sharedTitle } from '../mapResults';
import { ReportEvidence } from '../ReportEvidence';
import { result } from '../workflow';

export function Q31Screen() {
  const { c, data, loading } = useLiveData();
  const v = c.values;
  const report = data.reports.find((r) => r.id === v.reportId);
  const shared = data.sharedPins.find((r) => r.id === v.reportId);
  const title = report?.title || (shared ? sharedTitle(shared) : 'Report details');
  const location = report?.location || (shared ? formatCoordinates(shared) : '');
  const photos = [
    ...(report?.report_evidence ?? []).map((p) => p.storage_path),
    ...(report?.report_followups ?? []).flatMap((p) => (p.evidence_path ? [p.evidence_path] : [])),
  ];
  const i = Math.max(0, Math.min(photos.length - 1, Number(v.evidenceIndex) || 0));
  const observation = data.observations.find((o) => o.id === v.reportId);
  if (observation)
    return (
      <Frame id="562:828" width={393} height={852} background="#fff">
        <FlowSection top={69}>
          <View style={s.row}>
            <SmallButton label={tr('Back')} onPress={c.back} />
            <Text style={s.tag}>{tr('Published observation')}</Text>
          </View>
          <Text style={styles.heading}>{observation.title}</Text>
          <Text style={styles.title}>{observation.subtitle}</Text>
          <Text style={styles.body}>
            {tr('Observed · {value}', { value: periodLabel(observation.observed_period) })}
          </Text>
          <Text style={styles.body}>
            {observation.kind === 'wildlife' ? tr('Approximate area · ') : tr('Sampling site · ')}
            {formatCoordinates(observation)}
          </Text>
          <Text style={styles.body}>
            {observation.kind === 'wildlife'
              ? tr('A published bird observation near the Đà Nẵng coast.')
              : tr(
                  'Researchers sampled beach sediment here in November 2019 as part of a study of shoreline microplastics.',
                )}
          </Text>
          <Text style={styles.body}>{observation.citation}</Text>
          <View style={s.row}>
            <SmallButton
              label={tr('Open source')}
              selected
              onPress={() => c.run(() => Linking.openURL(observation.source_url))}
            />
            {observation.kind === 'sediment' && (
              <SmallButton
                label={tr('Directions')}
                onPress={() => {
                  c.setValue('mapKind', 'observation');
                  c.go('403:3026');
                }}
              />
            )}
            {observation.kind === 'wildlife' && (
              <SmallButton
                label={tr('Data license')}
                onPress={() =>
                  c.run(() => Linking.openURL('https://creativecommons.org/licenses/by/4.0/'))
                }
              />
            )}
          </View>
        </FlowSection>
      </Frame>
    );
  return (
    <Frame id="562:828" width={393} height={852} background="#fff">
      <FlowSection top={69}>
        <View style={s.row}>
          <SmallButton label={tr('Back')} onPress={c.back} />
          <Text style={s.tag}>{tr('Report detail')}</Text>
        </View>
        {report || shared ? (
          <>
            {photos[i] && (
              <View style={s.photo}>
                <ReportEvidence path={photos[i]} />
              </View>
            )}
            {photos.length > 1 && (
              <View style={s.row}>
                {photos.map((_, j) => (
                  <SmallButton
                    key={j}
                    selected={j === i}
                    label={tr('Photo {value}', { value: j + 1 })}
                    onPress={() => c.setValue('evidenceIndex', String(j))}
                  />
                ))}
              </View>
            )}
            <Text style={styles.heading}>{title}</Text>
            <View style={s.row}>
              {[report?.status || shared?.status, report?.details?.severity || shared?.severity]
                .filter(Boolean)
                .map((t) => (
                  <Text key={t} style={s.tag}>
                    {tr(t ?? '')}
                  </Text>
                ))}
            </View>
            <Text style={styles.body}>
              {report ? location : tr('Approximate area · {location}', { location })}
            </Text>
            <Text style={styles.body}>
              {report
                ? periodLabel(observedDate(report.details, report.created_at))
                : shared && periodLabel(shared.observed_on)}
            </Text>
            {!!report?.details?.observation && (
              <Text style={styles.body}>{report.details.observation}</Text>
            )}
            {report && report.owner_id === c.user?.id && !!parseReportCoordinates(location) && (
              <View style={s.sharing}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{tr('Share an approximate pin')}</Text>
                  <Text style={styles.body}>
                    {tr('Visible on the community map after review. You can withdraw it here.')}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel={tr('Share report pin')}
                  value={!!report.share_map_pin}
                  onValueChange={(visible) =>
                    c.run(async () => {
                      result(await supabase.rpc('set_my_map_pin', { target: report.id, visible }));
                      c.refresh();
                    }, true)
                  }
                />
              </View>
            )}
            <View style={s.row}>
              {!!location.trim() && (report || shared?.category !== 'animal') && (
                <SmallButton
                  label={tr('Directions')}
                  onPress={() => {
                    c.setValue('mapKind', 'report');
                    c.go('403:3026');
                  }}
                />
              )}
              <SmallButton
                label={tr('Create event')}
                selected
                onPress={() => {
                  c.setValue('eventPlace', location);
                  c.setValue('eventPoint', parseReportCoordinates(location) ? location : '');
                  c.go('258:1226');
                }}
              />
            </View>
          </>
        ) : (
          <Text style={styles.body}>
            {loading ? tr('Loading report…') : tr('Select a report from your history or the map.')}
          </Text>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  tag: {
    borderRadius: 13,
    backgroundColor: '#dbf3fa',
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 16,
    color: '#254654',
  },
  photo: { height: 210, borderRadius: 16, overflow: 'hidden', backgroundColor: '#edf7f9' },
  sharing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#eaf8fb',
  },
});
