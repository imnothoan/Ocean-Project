import { tr, trCount } from '../../i18n/messages';
import { shareText } from './share';
import { api } from '../../lib/api';
import type { useProjectData } from './useProjectData';
import { action, result, type Controller } from './workflow';
type Data = ReturnType<typeof useProjectData>['data'];
export function additionalBindings(c: Controller, data: Data, setAuth: (value: boolean) => void) {
  const { id, values: v, binding: b } = c;
  const share = (message: string) =>
    c.run(async () => {
      await shareText(message);
    });
  if (id === '666:3592') {
    b.labels['666:3898'] = data.profile.display_name || tr(c.user ? 'Community member' : 'Guest');
    b.labels['666:3959'] = data.profile.display_name || tr(c.user ? 'Community member' : 'Guest');
    for (const node of ['666:3905', '666:3967']) b.labels[node] = String(data.points);
    b.labels['721:365'] = trCount(data.saved.length, '{count} saved guide', '{count} saved guides');
    for (const node of ['666:3907', '666:3969']) b.labels[node] = '—';
    for (const node of ['666:3909', '666:3971', '666:3930', '666:3992'])
      b.labels[node] = String(data.registrations.filter((r) => r.status === 'approved').length);
    b.labels['666:3965'] = tr('Rankings');
    for (const node of ['666:3980', '666:3986']) b.labels[node] = '—';
    action(c, ['666:3901', '666:3963'], () => (c.user ? c.go('666:4366') : setAuth(true)));
  }
  if (id === '682:5716') {
    action(c, ['682:5759'], () =>
      c.run(async () => {
        if (v.quizAnswer !== 'recycling') throw new Error(tr('Try again'));
        result(await api.post('/api/learning/sorting-quiz', { answer: v.quizAnswer }));
        c.setValue('quizAnswer', '');
        c.refresh();
        c.go(v.quizOrigin || '263:2582');
        c.setValue('quizOrigin', '');
      }, true),
    );
  }
  if (id === '670:4692')
    action(c, ['670:4737', '670:4738'], () =>
      c.run(async () => {
        const code = result(await api.post<{ code: string }>('/api/gamification/rewards/redeem'))?.code;
        if (!code) throw new Error(tr('Could not save. Please try again.'));
        c.setValue('rewardCode', code);
        c.refresh();
      }, true),
    );
  if (id === '258:1500') {
    ['300:2544', '300:2547', '258:1536', '300:2553', '300:2556'].forEach((node, i) => {
      action(c, [node], () => c.setValue('rating', String(i + 1)));
      b.labels[node] = tr('Rate {value} of 5', { value: i + 1 });
    });
    b.labels['258:1502'] = v.rating
      ? tr('Your rating: {rating}/5', { rating: v.rating })
      : tr('How was your cleanup experience?');
  }
  if (id === '311:1506')
    action(c, ['311:1571'], () =>
      share(
        data.metrics.map((m) => m.metric_date + ': ' + m.total_kg + ' kg').join('\n') ||
          'Ocean Project · No recorded impact yet.',
      ),
    );
}
