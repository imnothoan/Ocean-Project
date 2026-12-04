import { tr, uiLocale } from '../../i18n/messages';
import { notificationBody } from './notificationCopy';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { OceanReport } from '../../lib/supabase';
import { DetailPage } from './DetailPage';
import { ReportEvidence } from './ReportEvidence';
import { styles, useLiveData } from './live';
import { shareText } from './share';

const statusLabel: Record<OceanReport['status'], string> = {
  submitted: 'Pending review',
  reviewing: 'Under review',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

function Action({
  label,
  onPress,
  id,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  id?: string;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={id}
      style={[s.button, secondary && s.secondary]}
      onPress={onPress}
    >
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Photo({ path, caption }: { path: string; caption?: string }) {
  return (
    <View style={s.photoCard}>
      <View style={s.photo}>
        <ReportEvidence path={path} />
      </View>
      {!!caption && <Text style={s.caption}>{caption}</Text>}
    </View>
  );
}

export function NotificationDetail() {
  const { c, data, loading } = useLiveData();
  const notice = data.notifications.find((row) => row.id === c.values.notificationId);
  const report = data.reports.find((row) => row.id === notice?.report_id);
  const evidence = report?.report_evidence?.[0]?.storage_path;
  function open(destination: string) {
    if (!report) return;
    c.setValue('reportId', report.id);
    c.setValue('mapKind', 'report');
    c.go(destination);
  }
  return (
    <DetailPage title={tr('Notification')}>
      {notice ? (
        <>
          <Text style={s.heading}>{tr(notice.title)}</Text>
          <Text style={s.caption}>{new Date(notice.created_at).toLocaleString(uiLocale())}</Text>
          <View style={s.notice}>
            <Image source={require('../../../assets/figma/mobile/897c5.svg')} style={s.icon} />
            <Text style={[styles.body, s.flex]}>{notificationBody(notice)}</Text>
          </View>
          {evidence && <Photo path={evidence} />}
          {report && (
            <>
              <View style={styles.row}>
                <Text style={styles.title}>{report.title}</Text>
                <Text style={styles.body}>{report.location}</Text>
                <Text style={s.caption}>{tr(statusLabel[report.status])}</Text>
              </View>
              <Action id="264:1167" label={tr('Track this report')} onPress={() => open('1249:216')} />
              <Action label={tr('View location')} secondary onPress={() => open('403:3026')} />
            </>
          )}
          {!!notice.report_id && !report && (
            <Text style={styles.body}>
              {loading ? tr('Loading report…') : tr('The linked report is unavailable.')}
            </Text>
          )}
        </>
      ) : (
        <Text style={styles.body}>
          {loading
            ? tr('Loading notification…')
            : tr('Choose a message from your inbox to see its details.')}
        </Text>
      )}
      <Action secondary label={tr('Open inbox')} onPress={() => c.go('230:2075')} />
    </DetailPage>
  );
}

export function ReportReceipt() {
  const { c, data } = useLiveData();
  const id = c.values.submittedReport;
  const report = data.reports.find((row) => row.id === id);
  // Show the acknowledged upload immediately so a background refresh cannot move the tracking button.
  const photo = report?.report_evidence?.[0]?.storage_path || c.values.receiptPhoto;
  const title = report?.title ?? c.values.receiptTitle;
  const location = report?.location ?? c.values.receiptLocation;
  return (
    <DetailPage title={tr('Report submitted')}>
      {!id && <Action label={tr('My reports')} onPress={() => c.go('230:1379')} />}
      {!!id && (
        <>
          {photo && <Photo path={photo} />}
          <View style={s.received}>
            <Image source={require('../../../assets/figma/mobile/eb9e2.svg')} style={s.icon} />
            <Text style={[styles.title, s.flex]}>{tr('Thank you for taking action!')}</Text>
          </View>
          <View style={styles.row}>
            <Text style={s.caption}>{tr('REPORT ID')}</Text>
            <Text selectable style={s.reference}>
              {id}
            </Text>
            <Action
              secondary
              id="250:412"
              label={tr('Share report reference')}
              onPress={() =>
                c.run(async () => {
                  await shareText(id);
                })
              }
            />
            {!!title && <Text style={styles.title}>{title}</Text>}
            {!!location && <Text style={styles.body}>{location}</Text>}
            <Text style={s.caption}>{tr(statusLabel[report?.status ?? 'submitted'])}</Text>
          </View>
          <Text style={styles.body}>
            {tr('You can track the review, add evidence and read status updates in My reports.')}
          </Text>
          <Action
            secondary
            id="250:434"
            label={tr('Create another report')}
            onPress={() => c.go('230:1093')}
          />
          <Action
            id="250:437"
            label={tr('Track this report')}
            onPress={() => {
              c.setValue('reportId', id);
              c.go('1249:216');
            }}
          />
        </>
      )}
    </DetailPage>
  );
}

export function ResolvedImpact() {
  const { c, data } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId && row.status === 'resolved');
  if (!report)
    return (
      <DetailPage title={tr('Report impact')}>
        <Text style={styles.body}>{tr('Choose a resolved report to see its outcome.')}</Text>
        <Action label={tr('My reports')} onPress={() => c.go('230:1379')} />
      </DetailPage>
    );
  const before = report.report_evidence?.[0]?.storage_path;
  const latest = (report.report_followups ?? [])
    .filter((f) => f.evidence_path)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const resolution = (report.report_status_history ?? [])
    .filter((h) => h.status === 'resolved')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return (
    <DetailPage title={tr('Report impact')}>
      <View style={s.received}>
        <Text style={styles.title}>{tr('Report resolved')}</Text>
      </View>
      <Text style={s.heading}>{report.title}</Text>
      <Text style={styles.body}>{report.location}</Text>
      <View style={s.pair}>
        {before && <Photo path={before} caption={tr('Original report')} />}
        {latest?.evidence_path && <Photo path={latest.evidence_path} caption={tr('Latest follow-up')} />}
      </View>
      <View style={styles.row}>
        <Text style={styles.title}>{tr('Review outcome')}</Text>
        {!!resolution && (
          <Text style={s.caption}>{new Date(resolution.created_at).toLocaleString(uiLocale())}</Text>
        )}
        {!!resolution?.note && <Text style={styles.body}>{resolution.note}</Text>}
        {!!latest?.note && <Text style={styles.body}>{latest.note}</Text>}
        <Text selectable style={s.reference}>
          {report.id}
        </Text>
      </View>
      <Action
        id="1253:555"
        label={tr('Share impact')}
        onPress={() =>
          c.run(async () => {
            await shareText(
              report.title +
                ' · ' + tr('Resolved') +
                (resolution
                  ? ' · ' + new Date(resolution.created_at).toLocaleDateString(uiLocale())
                  : ''),
            );
          })
        }
      />
      <Action
        secondary
        id="1253:557"
        label={tr('Report another issue')}
        onPress={() => c.go('230:1093')}
      />
    </DetailPage>
  );
}
const s = StyleSheet.create({
  heading: { ...styles.heading, fontSize: 24 },
  caption: { ...styles.body, fontFamily: 'AfacadFlux_600SemiBold' },
  button: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#43c4d6',
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: '#e7f4f7' },
  buttonText: { ...styles.title, color: '#123e4a', textAlign: 'center' },
  notice: {
    ...styles.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff2ec',
    borderWidth: 0,
  },
  icon: { width: 24, height: 24 },
  flex: { flex: 1 },
  received: {
    ...styles.row,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f8f2',
    gap: 10,
    borderWidth: 0,
  },
  reference: { ...styles.body, color: '#174954' },
  photoCard: { flexGrow: 1, flexShrink: 1, flexBasis: 135, gap: 4 },
  photo: {
    minHeight: 110,
    maxHeight: 220,
    width: '100%',
    aspectRatio: 1.7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#edf5f6',
    borderRadius: 12,
    overflow: 'hidden',
  },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
