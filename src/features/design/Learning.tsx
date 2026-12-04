import { tr, trCount, uiLocale } from '../../i18n/messages';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { action, result, type Controller } from './workflow';
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from './live';
import { SlidingSheet } from './SlidingSheet';
import { activityKinds, dayStreak, levelFor, lifetimeXp, memberActivity } from './activity';
import { badges, badgeProgress } from './badges';
import { BadgeMedal, ProgressTrack } from './BadgeCollection';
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
      {items.map((r, i) => (
        <ListRow
          key={r.date + i}
          title={r.title}
          description={tr('{value} · {value2}{points} points', {
            value: new Date(r.date).toLocaleDateString(uiLocale()),
            value2: r.points > 0 ? '+' : '',
            points: r.points,
          })}
        />
      ))}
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
export function MonthlyChart() {
  const { c, data } = useLiveData();
  const year = new Date().getFullYear();
  const amounts = Array.from({ length: 12 }, () => 0);
  for (const entry of memberActivity(data, c.user?.id)) {
    const date = new Date(entry.date);
    if (entry.points > 0 && date.getFullYear() === year) amounts[date.getMonth()] += entry.points;
  }
  const max = Math.max(1, ...amounts);
  return (
    <View
      accessibilityLabel={tr('Your earned XP by month')}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', padding: 3, gap: 3 }}
    >
      {amounts.map((points, i) => (
        <View
          key={i}
          style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}
        >
          <Text style={{ fontSize: 13, fontVariant: ['tabular-nums'], color: '#37586b' }}>{points || ''}</Text>
          <View
            style={{
              height: ((points / max) * 61 + '%') as `${number}%`,
              width: '70%',
              backgroundColor: '#43c4d6',
            }}
          />
          <Text style={{ fontSize: 13, color: '#37586b' }}>{i + 1}</Text>
        </View>
      ))}
    </View>
  );
}
export function learning(c: Controller, data: ProjectData) {
  const { id, binding: b, user, values: v } = c;
  if (id in guideNames) {
    const saved = data.saved.includes(id);
    b.labels.guideSave = saved ? tr('✓ Saved') : tr('Save guide');
    action(c, ['guideSave', '682:5575', '682:5577'], () =>
      c.run(async () => {
        if (saved)
          result(
            await supabase.from('saved_guides').delete().eq('user_id', user!.id).eq('frame_id', id),
          );
        else {
          const response = await supabase.from('saved_guides').insert({ frame_id: id });
          if (response.error?.code !== '23505') result(response);
        }
        c.refresh();
      }, true),
    );
  }
  if (id === '682:5569') {
    b.labels['682:5623'] = data.learning.some((a) => a.activity === 'green-guide')
      ? tr('Completed')
      : tr('Mark as done · +10 pts');
    action(c, ['682:5622', '682:5623'], () =>
      c.run(async () => {
        result(await supabase.rpc('complete_green_guide'));
        c.refresh();
        c.go('682:5379');
      }, true),
    );
  }
  if (!['666:3592', '263:2756', '218:2549', '670:4529'].includes(id))
    return;
  const activity = memberActivity(data, user?.id);
  const xp = lifetimeXp(data.earnings),
    level = levelFor(xp);
  const verified = data.reports.filter((r) => r.owner_id === user?.id && r.status === 'resolved');
  const completed = data.checkins.length;
  const streak = dayStreak(activity);
  const metrics = data.badgeMetrics ?? {};
  const known = !user || data.badgeMetrics !== null;
  const earned = badges.filter((badge) => badgeProgress(badge, metrics) === badge.target).length;
  if (id === '666:3592') {
    b.replacements['721:374'] = (
      <ProgressTrack fraction={level.fraction} track="#d2ebee" fill="#16667b" />
    );
    b.hidden.add('721:375');
    for (const n of ['666:3907', '666:3969']) b.labels[n] = trCount(streak, '{count} day', '{count} days');
    for (const n of ['666:3909', '666:3971', '666:3930', '666:3992']) b.labels[n] = String(completed);
    for (const n of ['666:3918', '666:3980']) b.labels[n] = '—';
    for (const n of ['666:3924', '666:3986'])
      b.labels[n] = String(verified.filter((r) => r.category === 'animal').length);
    for (const n of ['666:3925', '666:3987']) b.labels[n] = tr('Wildlife reports');
    Object.assign(b.labels, {
      '721:345': known ? tr('{earned} earned', { earned }) : '…',
      '721:357': data.points >= 300 ? tr('1 available') : tr('0 available'),
      '721:371': tr('LEVEL {number}', { number: level.number }),
      '721:372': tr(level.name),
      '721:373': xp + ' XP',
      '721:376': level.remaining
        ? tr('{remaining} XP to next level', { remaining: level.remaining })
        : tr('Top level'),
      '721:273': 'XP',
      '721:274': tr('Your monthly XP · {value}', { value: new Date().getFullYear() }),
      '721:338': tr('Level {number}', { number: level.number }),
      '721:315': tr('Wildlife reports'),
      '721:316': tr('{length} verified sightings', {
        length: verified.filter((r) => r.category === 'animal').length,
      }),
      '721:339': tr('{completed} event check-ins', { completed }),
    });
  }
  if (id === '263:2756') {
    const month = new Date().toLocaleDateString(uiLocale(), { month: 'short' });
    b.labels['263:2767'] = String(data.points);
    b.labels['263:2770'] = tr('{month} · {value} pts', {
      month,
      value: activity
        .filter((r) => r.date.slice(0, 7) === new Date().toISOString().slice(0, 7))
        .reduce((n, x) => n + x.points, 0),
    });
  }
  if (id === '218:2549') {
    const filter = v.badgeCategory || 'All';
    const chips = ['All', 'Community', 'Cleanup', 'Knowledge'];
    chips.forEach((category, i) => {
      const background = '218:' + (2567 + 2 * i),
        text = '218:' + (2568 + 2 * i);
      const selected = category === filter;
      b.replacements[background] = (
        <View style={{ flex: 1, borderRadius: 16, backgroundColor: selected ? '#0186a8' : '#edfbff' }} />
      );
      b.tint[text] = selected ? '#fff' : '#3f596b';
      b.labels[background] = tr(category);
      action(c, [background, text], () => c.setValue('badgeCategory', category));
    });
    const visible = badges.filter((badge) => filter === 'All' || badge.category === filter);
    b.replacements['218:2565'] = (
      <ProgressTrack fraction={earned / badges.length} track="rgba(255,255,255,0.25)" fill="#fec968" />
    );
    b.hidden.add('218:2566');
    b.labels['218:2563'] = known
      ? tr('{earned} of {length} badges', { earned, length: badges.length })
      : tr('Your badges');
    b.labels['218:2564'] = tr('Learn, report and attend events to earn badges.');
    b.labels['218:2576'] = known
      ? tr('{length} earned', {
          length: visible.filter((badge) => badgeProgress(badge, metrics) === badge.target).length,
        })
      : '…';
  }
  if (id === '670:4529') {
    const selected = badges.find((badge) => badge.title === v.badgeTitle) ?? badges[2];
    b.labels['670:4545'] = tr(selected.title);
    b.labels['670:4547'] = known
      ? badgeProgress(selected, metrics) === selected.target
        ? tr('EARNED')
        : tr('IN PROGRESS')
      : '…';
    b.replacements['670:4544'] = <BadgeMedal badge={selected} />;
  }
}
