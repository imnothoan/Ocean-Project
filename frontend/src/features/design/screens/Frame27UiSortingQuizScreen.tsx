import { Pressable, Text, StyleSheet, View } from 'react-native';
import { colors } from '../../../theme/tokens';
import { tr } from '../../../i18n/messages';
import { missionDay } from '../activity';
import { k, Primary, Mark } from '../CommunityKit';
import { foam, v } from '../CitizenKit';
import { BottleArt } from '../GuideDetail';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';

const answers = [
  [
    '682:5739',
    'recycling',
    'Recycling bin',
    'Check local rules for caps and flattening before collection.',
  ],
  ['682:5750', 'organic', 'Organic waste', 'PET is plastic. It does not break down into compost.'],
  [
    '682:5754',
    'hazardous',
    'Hazardous waste',
    'This bottle only held water. Containers for hazardous chemicals need separate handling.',
  ],
  [
    '682:5746',
    'general',
    'General waste',
    'The collection point accepts clean PET. Keep it separate from general waste.',
  ],
] as const;

// High Fidelity 2.0 · 7850:1500
export function Frame27UiSortingQuizScreen() {
  const { c, data } = useLiveData();
  const selected = answers.find(([, key]) => key === c.values.quizAnswer);
  const correct = selected?.[1] === 'recycling';
  const today = missionDay(new Date());
  const earned = data.earnings?.some(
    (e) => e.kind === 'sorting' && missionDay(new Date(e.earned_at)) === today,
  );
  return (
    <Frame
      id="682:5716"
      width={393}
      height={852}
      background="#fff"
      toolbar={{ title: 'Sorting quiz', backId: '682:5719' }}
      bottomControls={
        <View style={v.dock}>
          {correct ? (
            <Primary id="682:5759" label={tr('Finish quiz')} press={c.binding.actions['682:5759']} />
          ) : (
            <Pressable accessibilityRole="button" style={k.action} onPress={() => c.go('269:124')}>
              <Text style={k.link}>{tr('Review the guide')}</Text>
            </Pressable>
          )}
        </View>
      }
    >
      <FlowSection top={128}>
        <View style={[k.row, { justifyContent: 'space-between' }]}>
          <Text style={s.eyebrow}>{tr("Today's question")}</Text>
          <Text style={s.xp}>{earned ? tr('Earned · {points} XP', { points: 10 }) : '10 XP'}</Text>
        </View>
        <BottleArt />
        <Text accessibilityRole="header" style={v.title}>
          {tr('Where does this bottle go?')}
        </Text>
        <Text style={[k.text, { color: colors.ink }]}>
          {tr('A clean, empty water bottle at a site that accepts PET.')}
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={tr('Where does this bottle go?')}
          style={{ gap: 8, marginVertical: 5 }}
        >
          {answers.map(([id, key, title], index) => {
            const checked = selected?.[1] === key;
            return (
              <Pressable
                key={key}
                testID={id}
                accessibilityLabel={tr(title)}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                aria-checked={checked}
                onPress={() => c.setValue('quizAnswer', key)}
                style={({ pressed }) => [
                  k.row,
                  v.outline,
                  s.answer,
                  checked && (correct ? s.correct : s.retry),
                  pressed && k.press,
                ]}
              >
                <View
                  style={[
                    k.center,
                    s.letter,
                    checked && { backgroundColor: correct ? '#D2F0DF' : '#FFEAB7' },
                  ]}
                >
                  {checked && correct ? (
                    <Mark name="check" color="#036D62" />
                  ) : (
                    <Text style={[k.strong, { color: colors.primary }]}>{'ABCD'[index]}</Text>
                  )}
                </View>
                <Text style={[k.strong, k.grow]}>{tr(title)}</Text>
              </Pressable>
            );
          })}
        </View>
        <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
          {selected && (
            <Text style={[k.strong, { color: correct ? '#036D62' : '#854905' }]}>
              {tr(correct ? 'Correct!' : 'Try again')}
            </Text>
          )}
          <Text style={[k.text, { color: colors.ink }]}>
            {tr(selected?.[3] ?? 'Tap an answer to see why.')}
          </Text>
        </View>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  eyebrow: { ...k.link, flex: 1, textTransform: 'uppercase', fontSize: 15 },
  xp: {
    ...k.link,
    color: '#874800',
    paddingVertical: 5,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#FFF1CB',
  },
  answer: { minHeight: 55, paddingVertical: 8, paddingHorizontal: 11 },
  letter: { width: 36, height: 36, borderRadius: 18, backgroundColor: foam },
  correct: { backgroundColor: '#F0FAF6', borderColor: '#20856A' },
  retry: { backgroundColor: '#FFFAEF', borderColor: '#9E5C08' },
});
