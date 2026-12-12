import { tr } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { levels } from '../activity';
import { LevelSummary, useMemberLevel } from '../LevelSummary';
import { Frame } from '../components';
import { LevelJourney } from '../LevelJourney';
import { FlowSection, useLiveData } from '../live';

// Figma 240:442. The card and the journey grow with the member's font setting.
export function Frame16UiLevelsRewardsScreen() {
  const { c } = useLiveData();
  const { width, fontScale } = useWindowDimensions();
  const member = useMemberLevel();
  const { level, ready } = member;
  const reward = () => c.go('670:4692');
  return (
    <Frame
      toolbar={{ title: 'Levels & rewards', backId: '240:445' }}
      id="240:442"
      width={393}
      height={852}
      background="#ffffff"
    >
      <FlowSection top={130}>
        <View style={s.hero}>
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/de2f0.svg')}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/99c5d.svg')}
            style={s.sun}
          />
          <LevelSummary member={member} />
          <Pressable
            testID="levelProgressLink"
            accessibilityRole="button"
            accessibilityLabel={tr('Your level progress')}
            onPress={() => c.go('670:5193')}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <View style={s.row}>
          <Text style={s.heading}>{tr('Your level journey')}</Text>
          <Text style={s.secondary}>
            {ready
              ? tr('{number} of {length}', { number: level.number, length: levels.length })
              : '—'}
          </Text>
        </View>
        {ready && <LevelJourney level={level.number} />}
        <Pressable
          testID="levels-ranking-link"
          accessibilityRole="button"
          onPress={() => c.go('238:299')}
          style={s.rankingLink}
        >
          <Text style={s.link}>{tr('View public rankings')}</Text>
        </Pressable>
        <View style={s.divider} />
        <View style={s.row}>
          <Text style={s.heading}>{tr('Available rewards')}</Text>
          <Pressable testID="240:501" accessibilityRole="button" onPress={reward} hitSlop={8}>
            <Text style={s.link}>{tr('View all')}</Text>
          </Pressable>
        </View>
        <Pressable
          testID="759:542"
          accessibilityRole="button"
          accessibilityLabel={tr('Class reward, 300 points. View reward')}
          onPress={reward}
          style={[s.reward, width / fontScale < 340 && s.wide]}
        >
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/64cf8.png')}
            contentFit="cover"
            style={s.photo}
          />
          <Text style={s.rewardName}>{tr('Class reward')}</Text>
          <Text style={s.cost}>{tr('300 points')}</Text>
          <Text style={s.redeem}>{tr('Redeem')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const bold = 'AfacadFlux_700Bold',
  regular = 'AfacadFlux_400Regular';
const s = StyleSheet.create({
  hero: {
    minHeight: 145,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    padding: 17,
  },
  sun: { position: 'absolute', width: 65, height: 65, top: 0, right: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  heading: { fontFamily: bold, fontSize: 18, color: '#091727', flexShrink: 1 },
  secondary: { fontFamily: regular, fontSize: 14, color: '#516a7a' },
  divider: { height: 1, backgroundColor: '#d8e5ec', marginVertical: 4 },
  rankingLink: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  link: { fontFamily: bold, fontSize: 15, color: '#086c84' },
  reward: {
    width: '49%',
    minWidth: 132,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#c9d5de',
    padding: 12,
    gap: 12,
  },
  wide: { width: '100%' },
  photo: { width: '100%', aspectRatio: 1.58, borderRadius: 12 },
  rewardName: { fontFamily: bold, fontSize: 16, color: '#091727' },
  cost: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff5df',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontFamily: bold,
    fontSize: 14,
    color: '#3f596b',
  },
  redeem: {
    textAlign: 'center',
    borderRadius: 16,
    paddingVertical: 6,
    fontFamily: bold,
    fontSize: 15,
    color: '#083544',
  },
});
