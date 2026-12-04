import { tr, uiLocale } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { levelFor, levels, lifetimeXp } from '../activity';
import { ProgressTrack } from '../BadgeCollection';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { LevelJourney } from '../LevelJourney';
import { FlowSection, useLiveData } from '../live';

// Figma 240:442. The card and the journey grow with the member's font setting.
export function Frame16UiLevelsRewardsScreen() {
  const { c, data, loading } = useLiveData();
  const { width, fontScale } = useWindowDimensions();
  const xp = lifetimeXp(data.earnings);
  const level = levelFor(xp);
  const ready = !c.user || data.earnings !== null;
  const reward = () => c.go('670:4692');
  return (
    <Frame id="240:442" width={393} height={852} background="#ffffff">
      <Surface node="240:444" box={[112, 69, 167, 43]} fill="#a5e0f2" radius={20} />
      <Copy
        node="240:451"
        box={[123, 77, 145, 28]}
        text="Levels & rewards"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          lineHeight: 24,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Artwork
        node="240:445"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/b0dc5.svg')}
      />
      <Link node="240:445" box={[23, 69, 43, 43]} to="back" label="Back" />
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
          <View style={s.medal}>
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/ff801.svg')}
              style={StyleSheet.absoluteFill}
            />
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/d40bb.svg')}
              style={s.leaf}
            />
          </View>
          <View style={s.summary}>
            <Text style={s.eyebrow}>{tr('YOUR CURRENT LEVEL')}</Text>
            <Text style={s.level}>
              {ready
                ? tr('Level {number}', { number: level.number })
                : loading
                  ? tr('Loading level…')
                  : tr('Level unavailable')}
            </Text>
            {ready && (
              <>
                <Text style={s.name}>{tr(level.name)}</Text>
                <Text style={s.xp}>
                  {level.target
                    ? tr('{earned} / {needed} XP this level', {
                        earned: (xp - level.start).toLocaleString(uiLocale()),
                        needed: (level.target - level.start).toLocaleString(uiLocale()),
                      })
                    : tr('{points} XP earned', { points: xp.toLocaleString(uiLocale()) })}
                </Text>
                <View style={s.progress}>
                  <ProgressTrack
                    fraction={level.fraction}
                    track="#d7eff1"
                    fill="#16667b"
                  />
                </View>
                <Text style={s.xp}>
                  {level.next
                    ? tr('{value} XP to {next}', {
                        value: level.remaining.toLocaleString(uiLocale()),
                        next: tr(level.next),
                      })
                    : tr('Highest level')}
                </Text>
              </>
            )}
          </View>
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
            {ready ? tr('{number} of {length}', { number: level.number, length: levels.length }) : '—'}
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
  medal: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  leaf: { width: 29, height: 31 },
  sun: { position: 'absolute', width: 65, height: 65, top: 0, right: 0 },
  summary: { flex: 1, minWidth: 0, gap: 3 },
  eyebrow: { fontFamily: bold, fontSize: 14, color: '#154d60' },
  level: { fontFamily: bold, fontSize: 23, color: '#093342' },
  name: { fontFamily: bold, fontSize: 16, color: '#163d4c' },
  xp: { fontFamily: regular, fontSize: 15, color: '#163d4c' },
  progress: { height: 7, marginVertical: 2 },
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
