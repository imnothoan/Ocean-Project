import { tr, uiLocale } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { levels } from '../activity';
import { LevelSummary, useMemberLevel } from '../LevelSummary';
import { Frame } from '../components';
import { LevelJourney } from '../LevelJourney';
import { FlowSection, useLiveData } from '../live';
import { LevelSurface, v } from '../CitizenKit';
import { k, Mark } from '../CommunityKit';
import { colors } from '../../../theme/tokens';

// High Fidelity 2.0 · 7850:1093
export function Frame16UiLevelsRewardsScreen() {
  const { c, data } = useLiveData();
  const member = useMemberLevel();
  const { level, ready } = member;
  const reward = () => {
    c.setValue('rewardCode', '');
    c.go('670:4692');
  };
  return (
    <Frame
      toolbar={{ title: 'Levels & rewards', backId: '240:445' }}
      id="240:442"
      width={393}
      height={852}
      background="white"
    >
      <FlowSection top={132}>
        <LevelSurface>
          <LevelSummary member={member} />
          <Pressable
            accessibilityRole="button"
            style={[k.row, { minHeight: 44, justifyContent: 'space-between' }]}
            onPress={() => c.go('263:2756')}
          >
            <Text style={[k.link, { color: colors.navy }]}>{tr('Points history')}</Text>
            <Mark name="arrow" color={colors.navy} size={17} />
          </Pressable>
        </LevelSurface>
        <View style={[k.row, { marginTop: 14 }]}>
          <Text style={[v.sub, k.grow]}>{tr('Your level journey')}</Text>
          <Text style={k.link}>{ready ? level.number + ' / ' + levels.length : '—'}</Text>
        </View>
        {ready && <LevelJourney level={level.number} />}
        <Pressable
          testID="levelProgressLink"
          accessibilityRole="button"
          accessibilityLabel={tr('Your level progress')}
          onPress={() => c.go('670:5193')}
          style={[k.row, k.line, { minHeight: 68, paddingVertical: 10 }]}
        >
          <View style={k.grow}>
            <Text style={k.strong}>{tr(level.next ? 'Next level' : 'Highest level')}</Text>
            <Text style={k.meta}>
              {!ready
                ? member.title
                : level.next
                  ? tr(level.next) + ' · ' + level.target.toLocaleString(uiLocale()) + ' XP'
                  : tr(level.name)}
            </Text>
          </View>
          <Mark name="arrow" size={19} />
        </Pressable>
        <View style={[k.row, { marginTop: 10 }]}>
          <Text style={[v.sub, k.grow]}>{tr('Available rewards')}</Text>
          <Pressable testID="240:501" accessibilityRole="button" onPress={reward} style={k.action}>
            <Text style={k.link}>
              {ready ? tr('{points} pts', { points: data.points.toLocaleString(uiLocale()) }) : '…'}
            </Text>
          </Pressable>
        </View>
        <Pressable
          testID="759:542"
          accessibilityRole="button"
          onPress={reward}
          style={({ pressed }) => [v.outline, k.row, { padding: 14 }, pressed && k.press]}
        >
          <Image
            accessible={false}
            contentFit="contain"
            source={require('../../../../assets/figma/mobile/17224.png')}
            style={{ width: '31%', height: 104 }}
          />
          <View style={[k.grow, { gap: 8 }]}>
            <Text style={k.strong}>{tr('Team water refill')}</Text>
            <Text style={k.meta}>{tr('300 points')}</Text>
            <View
              style={{
                backgroundColor: colors.aqua,
                alignSelf: 'flex-start',
                paddingVertical: 8,
                paddingHorizontal: 20,
                borderRadius: 20,
              }}
            >
              <Text style={[k.link, { color: colors.navy }]}>{tr('View reward')}</Text>
            </View>
          </View>
        </Pressable>
        <Pressable
          testID="levels-ranking-link"
          accessibilityRole="button"
          onPress={() => c.go('238:299')}
          style={k.action}
        >
          <Text style={k.link}>{tr('View public rankings')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
