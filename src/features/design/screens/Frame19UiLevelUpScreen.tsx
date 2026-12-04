import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { levelFor, lifetimeXp } from '../activity';
import { badgeProgress, badges } from '../badges';
import { ProgressTrack } from '../BadgeCollection';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, useLiveData } from '../live';

const stars = [
  [5, 6, 10, require('../../../../assets/figma/mobile/f4c92.svg')],
  [20, 16, 6, require('../../../../assets/figma/mobile/e0ee4.svg')],
  [86, 9, 10, require('../../../../assets/figma/mobile/b3ebb.svg')],
  [94, 24, 6, require('../../../../assets/figma/mobile/5111d.svg')],
  [10, 40, 8, require('../../../../assets/figma/mobile/137da.svg')],
  [88, 45, 8, require('../../../../assets/figma/mobile/3d944.svg')],
  [28, 7, 6, require('../../../../assets/figma/mobile/2bdef.svg')],
  [76, 7, 6, require('../../../../assets/figma/mobile/e0ee4.svg')],
] as const;

// Figma 670:5193. The original artwork frames text that can expand in either language.
export function Frame19UiLevelUpScreen() {
  const { c, data, loading } = useLiveData();
  const xp = lifetimeXp(data.earnings);
  const level = levelFor(xp);
  const ready = !c.user || data.earnings !== null;
  const earned = badges.filter((b) => badgeProgress(b, data.badgeMetrics ?? {}) === b.target).length;
  const cards = [
    [
      '670:5228',
      'Rewards',
      '670:4692',
      tr('{length} claimed', { length: data.claims.length }),
      require('../../../../assets/figma/mobile/77e89.svg'),
      require('../../../../assets/figma/mobile/66829.svg'),
    ],
    [
      '670:5234',
      'Badges',
      '218:2549',
      data.badgeMetrics || !c.user ? tr('{earned} earned', { earned }) : '…',
      require('../../../../assets/figma/mobile/5218b.svg'),
      require('../../../../assets/figma/mobile/66694.svg'),
    ],
    [
      '670:5240',
      'Guides',
      '244:550',
      tr('{length} saved', { length: data.saved.length }),
      require('../../../../assets/figma/mobile/5218b.svg'),
      require('../../../../assets/figma/mobile/ace2d.svg'),
    ],
  ] as const;
  return (
    <Frame id="670:5193" width={393} height={852} background="#fff">
      <Surface node="670:5195" box={[101, 69, 191, 43]} fill="#a5e0f2" radius={20} />
      <Artwork
        node="670:5196"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/b0dc5.svg')}
      />
      <Link node="670:5196" box={[23, 69, 43, 43]} to="back" label="Back" />
      <Copy
        node="670:5202"
        box={[105, 77, 183, 27]}
        text="Your level"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#294858',
          textAlign: 'center',
        }}
      />
      <FlowSection top={132}>
        <View style={s.hero}>
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/69dc5.svg')}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          {stars.map(([left, top, size, source]) => (
            <Image
              key={left}
              accessible={false}
              source={source}
              style={{
                position: 'absolute',
                left: `${left}%`,
                top: `${top}%`,
                width: size,
                height: size,
              }}
            />
          ))}
          <View style={s.medal}>
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/8276c.svg')}
              style={StyleSheet.absoluteFill}
            />
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/551ee.svg')}
              style={{ width: 82, height: 82 }}
            />
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/e1792.svg')}
              style={{ position: 'absolute', width: 35, height: 35 }}
            />
          </View>
          {ready ? (
            <>
              <Text style={s.eyebrow}>
                {tr(level.number > 1 ? 'Level unlocked' : 'Your current level')}
              </Text>
              <Text testID="current-level" style={s.level}>
                {tr('Level {number}', { number: level.number })}
              </Text>
              <Text style={s.name}>{tr(level.name)}</Text>
              <View style={s.track}>
                <ProgressTrack fraction={level.fraction} track="#cfe9eb" fill="#17667a" />
              </View>
              <Text style={s.eyebrow}>
                {tr('{points} XP earned', { points: xp.toLocaleString(uiLocale()) })}
              </Text>
            </>
          ) : (
            <Text style={s.name}>{tr(loading ? 'Loading level…' : 'Level unavailable')}</Text>
          )}
        </View>
        <Text accessibilityRole="header" style={s.heading}>
          {tr('Your level progress')}
        </Text>
        <View style={s.row}>
          {cards.map(([id, label, route, detail, bg, icon]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              onPress={() => c.go(route)}
              style={s.card}
            >
              <Image
                accessible={false}
                source={require('../../../../assets/figma/mobile/71ee8.svg')}
                contentFit="fill"
                style={StyleSheet.absoluteFill}
              />
              <View style={s.iconBg}>
                <Image accessible={false} source={bg} style={StyleSheet.absoluteFill} />
                <Image
                  accessible={false}
                  source={icon}
                  contentFit="contain"
                  style={{ width: 20, height: 20 }}
                />
              </View>
              <Text style={s.label}>{tr(label)}</Text>
              <Text style={s.detail}>{ready ? detail : '…'}</Text>
            </Pressable>
          ))}
        </View>
        {ready && (
          <View style={s.next}>
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/b6298.svg')}
              contentFit="fill"
              style={StyleSheet.absoluteFill}
            />
            <Text style={s.name}>
              {level.next ? tr('Next level · {name}', { name: tr(level.next) }) : tr('Highest level')}
            </Text>
            <Text style={s.detail}>
              {level.next
                ? tr('{remaining} XP to go', { remaining: level.remaining.toLocaleString(uiLocale()) })
                : tr('All levels unlocked')}
            </Text>
          </View>
        )}
        <Pressable
          testID="670:5248"
          accessibilityRole="button"
          onPress={() => c.go('240:442')}
          style={s.primary}
        >
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/e6ba4.svg')}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/c6a5f.svg')}
            style={{ width: 16, height: 16 }}
          />
          <Text style={s.label}>{tr('View rewards')}</Text>
        </Pressable>
        <Pressable
          testID="670:5252"
          accessibilityRole="button"
          onPress={() => c.go('666:3592')}
          style={s.secondary}
        >
          <Text style={s.label}>{tr('Continue')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  hero: {
    minHeight: 270,
    borderRadius: 17,
    overflow: 'hidden',
    padding: 17,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  medal: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  eyebrow: { fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold', color: '#174353', textAlign: 'center' },
  level: {
    fontSize: 26,
    lineHeight: 31,
    fontFamily: 'AfacadFlux_700Bold',
    color: '#092f40',
    textAlign: 'center',
  },
  name: { fontSize: 18, lineHeight: 23, fontFamily: 'AfacadFlux_700Bold', color: '#123d4d' },
  track: { height: 8, width: '82%', marginVertical: 7 },
  heading: { fontSize: 20, fontFamily: 'AfacadFlux_700Bold', color: '#173949', marginTop: 5 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  card: {
    flexGrow: 1,
    flexBasis: 80,
    minHeight: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 8,
  },
  iconBg: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  label: {
    fontSize: 16,
    lineHeight: 20,
    fontFamily: 'AfacadFlux_700Bold',
    color: '#143d4d',
    textAlign: 'center',
  },
  detail: { fontSize: 15, lineHeight: 19, fontFamily: 'AfacadFlux_500Medium', color: '#405d67' },
  next: { padding: 15, gap: 3 },
  primary: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
