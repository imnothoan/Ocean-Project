import { tr, uiLocale } from '../../i18n/messages';
import { noticeDestination, noticeImportant, notificationBody } from './notificationCopy';
import { Text, View } from 'react-native';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from './live';
import { markNotificationRead } from '../../lib/services';
import { api } from '../../lib/api';
import { matchesQuery } from './communityView';
import { result } from './workflow';

export function ApplicationQueue() {
  const { c, data, loading } = useLiveData();
  const status = c.values.applicationStatus || 'pending';
  const filtered = data.applications.filter(
    (a) =>
      (status === 'all' || a.status === status) &&
      matchesQuery(c.values.applicationSearch || '', a.full_name, a.location),
  );
  return (
    <FlowSection top={236}>
      {filtered.map((a) => (
        <ListRow
          key={a.user_id}
          title={a.full_name}
          description={a.location + ' · ' + tr(a.status)}
          onPress={() => {
            c.setValue('applicantId', a.user_id);
            c.go('614:766');
          }}
        />
      ))}
      {!filtered.length && (
        <Text style={styles.body}>
          {loading ? tr('Loading applications…') : tr('No applications in this view.')}
        </Text>
      )}
    </FlowSection>
  );
}
export function ApplicantDetail() {
  const { c, data } = useLiveData();
  const a = data.applications.find((row) => row.user_id === c.values.applicantId);
  if (!a)
    return (
      <FlowSection top={140}>
        <Text style={styles.body}>{tr('Select a volunteer application.')}</Text>
      </FlowSection>
    );
  function decide(status: string) {
    c.run(async () => {
      result(
        await api.patch(`/api/volunteers/applications/${a!.user_id}`, { status }),
      );
      c.refresh('volunteer');
      c.go('605:523');
    }, true);
  }
  const reports = data.reports.filter((r) => r.owner_id === a.user_id);
  return (
    <FlowSection top={137}>
      <ListRow title={a.full_name} description={a.location + ' · ' + tr(a.status)} />
      <ListRow
        title={tr('Application details')}
        description={[a.email, a.phone, a.birth_date, a.hours, a.motivation].filter(Boolean).join('\n')}
      />
      <ListRow
        title={tr('Report statistics')}
        description={tr('{length} verified of {length2} reports', {
          length: reports.filter((r) => r.status === 'resolved').length,
          length2: reports.length,
        })}
      />
      {a.status === 'pending' && (
        <View style={styles.actions}>
          <SmallButton label={tr('Approve application')} onPress={() => decide('approved')} />
          <SmallButton label={tr('Reject application')} onPress={() => decide('rejected')} />
        </View>
      )}
    </FlowSection>
  );
}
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
