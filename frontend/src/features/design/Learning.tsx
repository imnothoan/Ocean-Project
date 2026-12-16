import { k, Mark } from './CommunityKit';
import { foam } from './CitizenKit';
import { tr, trCount, uiLocale } from '../../i18n/messages';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { action, result, type Controller } from './workflow';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from './live';
import { SlidingSheet } from './SlidingSheet';
import { activityKinds, dayStreak, memberActivity } from './activity';
import { badges, badgeProgress } from './badges';
import { guideNames } from './account';
import type { ProjectData } from './useProjectData';

export function ActivityHistory({ top, mode }: { top: number; mode: 'eco' | 'points' }) {
  const { c, data, loading } = useLiveData();
  const [picker, setPicker] = useState<'period' | 'kind'>();
  const year = new Date().getFullYear();
  const period = c.values.historyPeriod || 'This year';
  const kindKey = mode === 'eco' ? 'historyKind' : 'pointsKind';
  const kind = c.values[kindKey] || 'All activities';
  const items = memberActivity(data, c.user?.id).filter((item) => {
    const dateYear = new Date(item.date).getFullYear();
    return (
      (kind === 'All activities' || item.kind === kind) &&
      (mode === 'points' ||
        period === 'All time' ||
        dateYear === year - (period === 'Last year' ? 1 : 0))
    );
  });
  return (
    <FlowSection top={top}>
      <View style={[styles.actions, { justifyContent: 'space-between' }]}>
        {mode === 'eco' ? (
          <SmallButton label={tr(period) + ' ▾'} onPress={() => setPicker('period')} />
        ) : (
          <Text accessibilityRole="header" style={styles.title}>
            {tr('Transactions')}
          </Text>
        )}
        <SmallButton label={tr(kind) + ' ▾'} onPress={() => setPicker('kind')} />
      </View>
      {picker && (
        <SlidingSheet
          id="eco-history-filter"
          title={picker === 'period' ? tr('Time period') : tr('Activity type')}
          edge="bottom"
          onClose={() => setPicker(undefined)}
        >
          {(dismiss) =>
            (picker === 'period'
              ? ['This year', 'Last year', 'All time']
              : ['All activities', ...activityKinds]
            ).map((option) => (
              <SmallButton
                key={option}
                label={tr(option)}
                selected={option === (picker === 'period' ? period : kind)}
                onPress={() =>
                  dismiss(() => c.setValue(picker === 'period' ? 'historyPeriod' : kindKey, option))
                }
              />
            ))
          }
        </SlidingSheet>
      )}
      {items.map((r, i) =>
        mode === 'points' ? (
          <View key={r.date + i} style={[k.row, k.line, { paddingVertical: 14 }]}>
            <View
              style={[k.center, { width: 42, height: 42, borderRadius: 21, backgroundColor: foam }]}
            >
              <Mark
                name={
                  r.kind === 'Community support'
                    ? 'like'
                    : r.kind === 'Verified reports'
                      ? 'pin'
                      : r.kind === 'Event check-ins'
                        ? 'people'
                        : r.kind === 'Learning'
                          ? 'check'
                          : 'share'
                }
                color="#006F86"
              />
            </View>
            <View style={k.grow}>
              <Text style={k.strong}>{r.title}</Text>
              <Text style={k.meta}>
                {new Date(r.date).toLocaleString(uiLocale(), {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
              {r.claimId && (
                <Pressable
                  accessibilityRole="button"
                  style={[k.action, { alignSelf: 'flex-start' }]}
                  onPress={() => {
                    c.setValue('rewardCode', r.claimId!);
                    c.go('670:4692');
                  }}
                >
                  <Text style={k.link}>{tr('Show claim code')}</Text>
                </Pressable>
              )}
            </View>
            <Text style={[k.link, { color: r.points > 0 ? '#036D62' : '#A42D3B' }]}>
              {r.points > 0 ? '+' + r.points + ' XP' : tr('{points} pts', { points: r.points })}
            </Text>
          </View>
        ) : (
          <ListRow
            key={r.date + i}
            title={r.title}
            description={tr('{value} · {value2}{points} points', {
              value: new Date(r.date).toLocaleDateString(uiLocale()),
              value2: r.points > 0 ? '+' : '',
              points: r.points,
            })}
          />
        ),
      )}
      {!items.length && (
        <Text style={styles.body}>
          {loading
            ? tr('Loading activity…')
            : mode === 'eco' || kind !== 'All activities'
              ? tr('No activity matches these filters.')
              : tr('No points activity yet.')}
        </Text>
      )}
    </FlowSection>
  );
}
export function learning(c: Controller, data: ProjectData) {
  const { id, binding: b, user, values: v } = c;
  if (id in guideNames) {
    const saved = data.saved.includes(id);
    b.labels.guideSave = saved ? tr('✓ Saved') : tr('Save guide');
    action(c, ['guideSave', '682:5575', '682:5577'], () =>
      c.run(async () => {
        if (saved) result(await api.delete(`/api/learning/saved/${encodeURIComponent(id)}`));
        else result(await api.put(`/api/learning/saved/${encodeURIComponent(id)}`));
        c.refresh('bookmark');
      }, true),
    );
  }
  if (id === '682:5569') {
    b.labels['682:5623'] = data.learning.some((a) => a.activity === 'green-guide')
      ? tr('Completed')
      : tr('Mark as done · +10 pts');
    action(c, ['682:5622', '682:5623'], () =>
      c.run(async () => {
        result(await api.post('/api/learning/green-guide/complete'));
        c.refresh('lesson');
        c.go('682:5379');
      }, true),
    );
  }
  if (id === '666:3592') {
    // Streaks only count positive awards. Avoid joining and sorting the full
    // transaction history on every profile render.
    const streak = dayStreak((data.earnings ?? []).map(row => ({ points: row.xp, date: row.earned_at })));
    const metrics = data.badgeMetrics ?? {};
    // The badge query already counts this member's resolved animal reports.
    const sightings = user ? metrics.wildlife ?? '…' : 0;
    const completed = user ? data.myImpact?.count ?? '…' : 0;
    const known = !user || data.badgeMetrics !== null;
    const earned = badges.filter((badge) => badgeProgress(badge, metrics) === badge.target).length;
    for (const n of ['666:3907', '666:3969'])
      b.labels[n] = trCount(streak, '{count} day', '{count} days');
    for (const n of ['666:3909', '666:3971', '666:3930', '666:3992']) b.labels[n] = String(completed);
    for (const n of ['666:3918', '666:3980']) b.labels[n] = '—';
    for (const n of ['666:3924', '666:3986'])
      b.labels[n] = String(sightings);
    for (const n of ['666:3925', '666:3987']) b.labels[n] = tr('Wildlife reports');
    Object.assign(b.labels, {
      '721:345': known ? tr('{earned} earned', { earned }) : '…',
      '721:357': data.points >= 300 ? tr('Ready to redeem') : tr('Class reward · 300 points'),
      '721:315': tr('Wildlife reports'),
      '721:316': tr('{length} verified sightings', {
        length: sightings,
      }),
      '721:339': tr('{completed} event check-ins', { completed }),
    });
  }
}
