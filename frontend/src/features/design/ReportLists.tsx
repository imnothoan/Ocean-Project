import { SearchHeader, SearchRow } from './ScreenHeader';
import { StatusBadge, states } from './ReportStatus';
import { tr, uiLocale } from '../../i18n/messages';
import { notificationBody, reviewNote } from './notificationCopy';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from './live';
import { ReportEvidence } from './ReportEvidence';
import { matchesQuery } from './communityView';
import { result } from './workflow';
import { markNotificationRead, type OceanReport } from '../../lib/services';

const filters = [
  ['All', '253:465', 'All'],
  ['submitted', '253:468', states.submitted.label],
  ['reviewing', 'filter-reviewing', states.reviewing.label],
  ['resolved', '253:471', states.resolved.label],
  ['rejected', 'filter-rejected', states.rejected.label],
] as const;
const severity = [
  ['All', '292:4029', 'All Severity'],
  ['Urgent', '292:4030', 'Urgent'],
  ['Moderate', '292:4031', 'Moderate'],
  ['Low', 'filter-low', 'Low'],
] as const;

export function ReportFilters({ moderation = false }: { moderation?: boolean }) {
  const { c } = useLiveData();
  const selection = moderation ? 'modSeverity' : 'historyFilter';
  const search = tr('Search title, ID, or area');
  const { height, fontScale } = useWindowDimensions();
  const compact = fontScale > 1.3 || height < 560;
  const options = (
    <View style={[styles.actions, compact && { flexWrap: 'nowrap' }]}>
      {(moderation ? severity : filters).map(([key, id, label]) => {
        const chosen = (c.values[selection] || 'All') === key;
        return (
          <Pressable
            key={key}
            testID={id}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => c.setValue(selection, key)}
            style={[s.filter, chosen && s.selected]}
          >
            <Text style={[s.label, chosen && s.on]}>{tr(label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <SearchHeader>
      {moderation ? (
        <SearchRow
          id="292:4025"
          label={search}
          placeholder={search}
          value={c.values.modSearch}
          change={(text) => c.setValue('modSearch', text)}
        />
      ) : (
        <Text style={s.kicker}>{tr('FILTER BY STATUS')}</Text>
      )}
      {compact ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {options}
        </ScrollView>
      ) : (
        options
      )}
    </SearchHeader>
  );
}

export function ReportHistory({ moderation = false }: { moderation?: boolean }) {
  const { c, data, loading } = useLiveData();
  const { values: v } = c;
  const usersReports = data.reports.filter((r) => r.owner_id === c.user?.id);
  const rows = moderation
    ? data.reports.filter(
        (r) =>
          ['submitted', 'reviewing'].includes(r.status) &&
          matchesQuery(v.modSearch || '', r.title, r.location, r.id) &&
          (!v.modSeverity ||
            v.modSeverity === 'All' ||
            (v.modSeverity === 'Urgent'
              ? ['High', 'Critical', 'Urgent'].includes(r.details?.severity || '')
              : r.details?.severity === v.modSeverity)),
      )
    : usersReports.filter(
        (r) => !v.historyFilter || v.historyFilter === 'All' || r.status === v.historyFilter,
      );
  const open = (row: OceanReport) => {
    c.setValue('reportId', row.id);
    c.setValue('rejectReason', '');
    c.setValue('evidenceIndex', '0');
    c.go(moderation ? '692:816' : '1249:216');
  };
  return (
    <FlowSection top={120}>
      {moderation && (
        <Text style={styles.body}>
          {tr('{length} reports awaiting review', { length: rows.length })}
        </Text>
      )}
      {rows.map((r) => (
        <ListRow
          key={r.id}
          title={r.title}
          description={[
            r.location,
            new Date(r.created_at).toLocaleDateString(uiLocale()),
            moderation && r.details?.severity ? tr(r.details.severity) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
          onPress={() => open(r)}
        >
          <StatusBadge status={r.status} />
        </ListRow>
      ))}
      {!rows.length && (
        <Text style={styles.body}>
          {loading
            ? tr('Loading reports…')
            : moderation && !v.modSearch && (!v.modSeverity || v.modSeverity === 'All')
              ? tr('No pending reports.')
              : tr('No reports match this filter.')}
        </Text>
      )}
      {!moderation && (
        <SmallButton label={tr('Create new report')} onPress={() => c.go('230:1093')} />
      )}
    </FlowSection>
  );
}

export function ReportTimeline() {
  const { c, data, loading } = useLiveData();
  const report = data.reports.find((r) => r.id === c.values.reportId);
  if (!report)
    return (
      <FlowSection top={128}>
        <Text style={styles.body}>
          {loading ? tr('Loading report…') : tr('Report unavailable.')}
        </Text>
      </FlowSection>
    );
  const history = [...(report.report_status_history || [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
  const path = report.report_evidence?.[0]?.storage_path;
  return (
    <FlowSection top={128}>
      <View style={s.summary}>
        <View style={s.row}>
          {!!path && (
            <View style={s.evidence}>
              <ReportEvidence path={path} />
            </View>
          )}
          <View style={s.details}>
            <Text style={s.name}>{report.title}</Text>
            <Text style={styles.body}>{report.location}</Text>
          </View>
        </View>
        <StatusBadge status={report.status} />
        <Text style={s.message}>{tr(states[report.status].hint)}</Text>
        <Pressable
          accessibilityRole="button"
          testID="1249:233"
          onPress={c.binding.actions['1249:233']}
          style={s.reference}
        >
          <Text style={s.label}>
            {tr('Report ID')} · {c.binding.labels['1249:233']}
          </Text>
          <Text style={styles.body}>{new Date(report.created_at).toLocaleString(uiLocale())}</Text>
        </Pressable>
      </View>
      {!!history.length && <Text style={styles.heading}>{tr('Status history')}</Text>}
      {history.map((step, i) => (
        <View key={step.created_at + step.status + i} style={s.step}>
          <View style={s.rail}>
            {i < history.length - 1 && <View style={s.line} />}
            <View style={[s.marker, { backgroundColor: states[step.status].ink }]} />
          </View>
          <View style={s.event}>
            <Text style={[styles.title, { color: states[step.status].ink }]}>
              {tr(step.status === 'submitted' ? 'Submitted' : states[step.status].label)}
            </Text>
            <Text style={styles.body}>{new Date(step.created_at).toLocaleString(uiLocale())}</Text>
            {!!step.note && <Text style={s.message}>{reviewNote(step.note)}</Text>}
          </View>
        </View>
      ))}
      <View style={styles.actions}>
        {report.owner_id === c.user?.id && (
          <>
            {report.status === 'rejected' && (
              <SmallButton label={tr('Create new report')} selected onPress={() => c.go('230:1093')} />
            )}
            {report.status === 'submitted' && (
              <SmallButton label={tr('Edit report')} onPress={() => c.go('1253:343')} />
            )}
            <SmallButton label={tr('Add follow-up evidence')} onPress={() => c.go('1253:427')} />
          </>
        )}
        {report.status === 'resolved' && (
          <SmallButton label={tr('View impact')} onPress={() => c.go('1253:517')} />
        )}
      </View>
      {!!report.report_followups?.length && <Text style={styles.heading}>{tr('Follow-up')}</Text>}
      {(report.report_followups || []).map((f, i) => (
        <ListRow
          key={f.created_at + i}
          title={f.note || tr('Photo update')}
          description={new Date(f.created_at).toLocaleString(uiLocale())}
        >
          {!!f.evidence_path && (
            <View style={{ height: 140 }}>
              <ReportEvidence path={f.evidence_path} />
            </View>
          )}
        </ListRow>
      ))}
    </FlowSection>
  );
}

export function ReportInbox() {
  const { c, data, loading } = useLiveData();
  const filter = c.values.inboxFilter;
  const titles = new Map(data.reports.map((r) => [r.id, r.title]));
  const rows = data.notifications.filter((n) =>
    filter === 'Unread' ? !n.read_at : filter === 'Alerts' ? !!n.report_id : true,
  );
  return (
    <FlowSection top={267}>
      {rows.map((n) => (
        <ListRow
          key={n.id}
          title={(n.report_id && titles.get(n.report_id)) || tr(n.title)}
          description={
            notificationBody(n) +
            ' · ' +
            new Date(n.created_at).toLocaleDateString(uiLocale()) +
            (n.read_at ? '' : ' · ' + tr('Unread'))
          }
          onPress={() =>
            c.run(async () => {
              if (!n.read_at) result(await markNotificationRead(n.id));
              c.setValue('notificationId', n.id);
              c.setValue('reportId', n.report_id || '');
              c.refresh();
              if (n.title === 'Volunteer application') {
                const own = data.applications.find((a) => a.user_id === c.user?.id);
                c.go(own?.status === 'approved' ? '1335:4216' : '1335:4104');
              } else c.go('230:2052');
            }, true)
          }
        />
      ))}
      {!rows.length && (
        <Text style={styles.body}>
          {loading ? tr('Loading notifications…') : tr('No notifications in this view.')}
        </Text>
      )}
    </FlowSection>
  );
}

const s = StyleSheet.create({
  kicker: { fontSize: 14, fontFamily: 'AfacadFlux_700Bold', color: '#426171', letterSpacing: 0.5 },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 22,
    backgroundColor: '#eaf4f7',
  },
  selected: { backgroundColor: '#046e84' },
  label: { color: '#14546a', fontFamily: 'AfacadFlux_700Bold', fontSize: 16 },
  on: { color: '#fff' },
  summary: { padding: 16, borderRadius: 20, gap: 12, backgroundColor: '#f0f8fb' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  details: { flex: 1, gap: 4 },
  name: { fontFamily: 'AfacadFlux_700Bold', color: '#123144', fontSize: 21, lineHeight: 26 },
  evidence: {
    width: 72,
    height: 76,
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#deedf3',
    justifyContent: 'center',
  },
  message: { color: '#244858', fontFamily: 'AfacadFlux_400Regular', fontSize: 17, lineHeight: 22 },
  reference: {
    minHeight: 44,
    gap: 2,
    borderTopWidth: 1,
    borderTopColor: '#cce0e9',
    paddingTop: 10,
  },
  step: { flexDirection: 'row', gap: 12 },
  rail: { width: 18, alignItems: 'center', paddingTop: 5 },
  marker: { width: 12, height: 12, borderRadius: 6 },
  line: { position: 'absolute', top: 10, bottom: -18, width: 2, backgroundColor: '#c5dce3' },
  event: { flex: 1, gap: 4, paddingBottom: 12 },
});
