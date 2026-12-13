import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { colors } from '../../../theme/tokens';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { LevelSurface, foam, v } from '../CitizenKit';
import { Mark, k, Primary } from '../CommunityKit';
import { useMemberLevel } from '../LevelSummary';
import { ProgressTrack } from '../BadgeCollection';

// High Fidelity 2.0 · 7850:1264. A preview must not announce an unearned level.
export function Frame19UiLevelUpScreen() {
  const { c } = useLiveData();
  const { level, title, ready, xp } = useMemberLevel();
  const unlocked = ready && c.values.unlockedLevel === String(level.number);
  return (
    <Frame
      toolbar={{ title: 'Your level', backId: '670:5196' }}
      id="670:5193"
      width={393}
      height={852}
      background="white"
    >
      <FlowSection top={132}>
        <LevelSurface>
          <View
            style={[
              k.center,
              {
                alignSelf: 'center',
                borderRadius: 80,
                backgroundColor: '#FFFFFF33',
                width: 138,
                height: 138,
              },
            ]}
          >
            <View
              style={[
                k.center,
                {
                  width: 108,
                  height: 108,
                  borderRadius: 58,
                  borderWidth: 12,
                  borderColor: '#B6EAF2',
                  backgroundColor: colors.aquaPressed,
                },
              ]}
            >
              <Image
                source={require('../../../../assets/figma/mobile/d40bb.svg')}
                contentFit="contain"
                tintColor="white"
                style={{ width: 46, height: 46 }}
                accessible={false}
              />
            </View>
          </View>
          <Text style={[k.text, { textAlign: 'center' }]}>
            {tr(unlocked ? 'Level unlocked' : 'Your current level')}
          </Text>
          <Text testID="current-level" style={[v.title, { textAlign: 'center' }]}>
            {title}
          </Text>
          {ready && (
            <>
              <Text style={[v.sub, { textAlign: 'center' }]}>{tr(level.name)}</Text>
              <View style={{ height: 10 }}>
                <ProgressTrack fraction={level.fraction} track="#E5F7FA" fill={colors.warning} />
              </View>
              <Text style={[k.text, { textAlign: 'center' }]}>
                {tr('{points} XP earned', { points: xp.toLocaleString(uiLocale()) })}
              </Text>
            </>
          )}
        </LevelSurface>
        {ready && (
          <View style={{ gap: 6, marginTop: 18 }}>
            <Text style={v.sub}>
              {level.next ? tr('Next level · {name}', { name: tr(level.next) }) : tr('Highest level')}
            </Text>
            {level.next && (
              <Text style={k.text}>
                {tr('{remaining} XP to go', { remaining: level.remaining.toLocaleString(uiLocale()) })}
              </Text>
            )}
          </View>
        )}
        {(
          [
            ['670:5240', 'Sorting quiz', '682:5716', 'One correct quiz earns 10 XP each day.', 'check'],
            [
              '670:5234',
              'Support 3 community posts',
              '101:2769',
              'Like or comment on three different posts.',
              'people',
            ],
          ] as const
        ).map(([id, label, route, detail, icon]) => (
          <Pressable
            key={id}
            testID={id}
            accessibilityRole="button"
            onPress={() => {
              if (route === '682:5716') c.setValue('quizAnswer', '');
              c.go(route);
            }}
            style={[k.row, k.line, { paddingVertical: 12 }]}
          >
            <View
              style={[k.center, { width: 44, height: 44, borderRadius: 22, backgroundColor: foam }]}
            >
              <Mark name={icon} color={colors.primary} />
            </View>
            <View style={k.grow}>
              <Text style={k.strong}>{tr(label)}</Text>
              <Text style={k.meta}>{tr(detail)}</Text>
            </View>
            <Mark name="arrow" size={18} />
          </Pressable>
        ))}
        <Primary id="670:5252" label={tr("Today's missions")} press={() => c.go('670:5000')} />
        <Pressable
          testID="670:5248"
          accessibilityRole="button"
          style={k.action}
          onPress={() => c.go('240:442')}
        >
          <Text style={k.link}>{tr('View rewards')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
