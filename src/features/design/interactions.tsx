import { tr } from '../../i18n/messages';
import { shareText } from './share';
import { Linking } from 'react-native';
import { supabase } from '../../lib/supabase';
import type { useProjectData } from './useProjectData';
import { action, choices, field, result, type Controller } from './workflow';
type Data = ReturnType<typeof useProjectData>['data'];
export function additionalBindings(
  c: Controller,
  data: Data,
  setAuth: (value: boolean) => void,
  notice: (msg: string) => void,
) {
  const { id, values: v, binding: b } = c;
  const share = (message: string) =>
    c.run(async () => {
      await shareText(message);
    });
  if (id === '666:3592') {
    b.labels['666:3898'] = data.profile.display_name || tr('Guest');
    b.labels['666:3959'] = data.profile.display_name || tr('Guest');
    for (const node of ['666:3905', '666:3967']) b.labels[node] = String(data.points);
    b.labels['721:365'] = tr('{length} saved guides', { length: data.saved.length });
    b.labels['721:373'] = data.points + ' XP';
    for (const node of ['666:3907', '666:3969']) b.labels[node] = '—';
    for (const node of ['666:3909', '666:3971', '666:3930', '666:3992'])
      b.labels[node] = String(data.registrations.filter((r) => r.status === 'approved').length);
    b.labels['666:3965'] = c.user && data.profile.public_ranking ? tr('Rankings') : tr('Unranked');
    for (const node of ['666:3980', '666:3986']) b.labels[node] = '—';
    action(c, ['666:3901', '666:3963'], () => (c.user ? c.go('666:4366') : setAuth(true)));
  }
  if (id === '670:5000') {
    action(c, ['670:5072'], () => c.go('101:2769'));
    action(c, ['670:5081'], () => c.go('258:426'));
    action(c, ['670:5058', '670:5059'], () => c.go('263:2582'));
  }

  if (id === '682:5716') {
    const options = {
      '682:5739': 'recycling',
      '682:5746': 'general',
      '682:5750': 'organic',
      '682:5754': 'hazardous',
    };
    choices(c, 'quizAnswer', options);
    b.labels['682:5728'] = tr('Sorting quiz');
    b.labels['682:5730'] = 'PET';
    b.labels['682:5756'] = v.quizAnswer
      ? v.quizAnswer === 'recycling'
        ? tr('Correct!')
        : tr('Try again')
      : tr('Choose an answer');
    b.labels['682:5757'] =
      v.quizAnswer === 'recycling' ? tr('Rinse the bottle and flatten it before recycling.') : '';
    action(c, ['682:5759'], () =>
      c.run(async () => {
        if (v.quizAnswer !== 'recycling') throw new Error('Chọn đáp án đúng trước khi tiếp tục.');
        result(await supabase.rpc('complete_sorting_quiz', { answer: v.quizAnswer }));
        c.setValue('quizAnswer', '');
        c.refresh();
        c.go('263:2582');
      }, true),
    );
  }
  if (id === '670:4692') {
    b.labels['670:4712'] = tr('{points} pts', { points: data.points });
    b.labels['670:4716'] = tr('{value} pts', { value: Math.max(0, data.points - 300) });
    b.labels['670:4707'] = tr('CLASS REWARD');
    b.labels['670:4708'] = tr('Class reward');
    b.labels['670:4709'] = tr('Redeem points for an Ocean Project classroom reward.');
    b.labels['670:4726'] = tr('Keep your claim code for the class organizer.');
  }
  if (id === '670:4692')
    action(c, ['670:4737', '670:4738'], () =>
      c.run(async () => {
        const code = result(await supabase.rpc('redeem_class_reward'));
        notice('Mã phần thưởng học tập: ' + String(code));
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
