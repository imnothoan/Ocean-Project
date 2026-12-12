import { formatInterest } from '../FormChoices';
import { BrandHeader } from '../ScreenHeader';
import { tr, trCount } from '../../../i18n/messages';
import { LanguageSettings } from '../LanguageSettings';
import { ProfileImpactChart } from '../ProfileImpactChart';
import { BadgeMedal } from '../BadgeCollection';
import { badges, badgeProgress } from '../badges';
import { regionalWeighIns, weightText } from '../impactMeasurements';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlowSection, useLiveData } from '../live';
import { Footer, Frame } from '../components';

// Figma 666:3592 · 10_UI_My_Profile_Eco_Impact
export function Frame10UiMyProfileEcoImpactScreen() {
  const { c, data, loading } = useLiveData();
  const { labels, actions } = c.binding;
  const attended = new Set(data.checkins.map((row) => row.event_id));
  const weighed = regionalWeighIns(data.recaps, data.events.filter((event) => attended.has(event.id)));
  const teamWeight = weighed.length
    ? weightText(weighed.reduce((sum, r) => sum + Number(r.total_kg), 0)) + ' kg'
    : tr('Not weighed');
  const ready = !c.user || data.earnings !== null;
  const metrics = data.badgeMetrics ?? {};
  const highlights = badges.filter(
    (badge) => badge.title === 'First Cleanup' || badge.title === 'Wildlife Friend',
  );
  const shortcuts = [
    {
      id: '721:342',
      title: 'Achievements & badges',
      subtitle: labels['721:345'],
      open: () => c.go('218:2549'),
    },
    {
      id: '721:348',
      title: 'Points history',
      subtitle: 'View transactions',
      open: () => c.go('263:2756'),
    },
    { id: '721:354', title: 'Rewards', subtitle: labels['721:357'], open: () => c.go('240:442') },
    {
      id: '721:360',
      title: labels['721:362'],
      subtitle: c.user
        ? trCount(data.saved.length, '{count} saved guide', '{count} saved guides')
        : 'Waste, wildlife and green living',
      open: actions['721:360'],
    },
    {
      id: 'profile-volunteer',
      title: 'Volunteering',
      subtitle: 'Applications, training and updates',
      open: () => c.go('1358:343'),
    },
  ];
  return (
    <Frame header={<BrandHeader />} id="666:3592" width={393.0} height={1189.4} background={'#ffffff'}>
      <FlowSection top={65} padding={20}>
        <View style={s.identity}>
          <View style={s.person}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Profile picture')}
              style={s.avatar} onPress={actions['666:3963']}>
              {data.avatarUrl ? (
                <Image testID="profile-avatar" source={{ uri: data.avatarUrl }} cachePolicy="memory"
                  contentFit="cover" accessible={false} style={StyleSheet.absoluteFill} />
              ) : <Text style={s.rowTitle}>{labels['666:3960']}</Text>}
            </Pressable>
            <View style={s.copy}>
              <Text accessibilityRole="header" style={s.memberName}>{labels['666:3898']}</Text>
              {!!data.profile.handle && <Text style={s.metadata}>@{data.profile.handle}</Text>}
              {!!data.profile.location && <Text style={s.metadata}>{data.profile.location}</Text>}
            </View>
            <Pressable testID="721:900" accessibilityRole="button" accessibilityLabel={tr('Export and share')}
              onPress={() => c.go('311:1506')} style={s.share}>
              <Image accessible={false} contentFit="contain"
                source={require('../../../../assets/figma/mobile/91f35.svg')} style={{ width: 24, height: 25 }} />
            </Pressable>
          </View>
          {!!data.profile.bio && <Text testID="profile-bio" style={s.bio}>{data.profile.bio}</Text>}
          {!!data.profile.interests.length && (
            <View style={s.interests} testID="profile-interests">
              {data.profile.interests.map((interest) => (
                <View style={s.interest} key={interest}>
                  <Text style={s.smallAction}>{formatInterest(interest)}</Text>
                </View>
              ))}
            </View>
          )}
          <View style={s.actions}>
            <Pressable testID="759:518" accessibilityRole="button" onPress={actions['666:3963']} style={s.edit}>
              <Text style={s.editLabel}>{tr('Edit profile')}</Text>
            </Pressable>
            <Pressable testID="759:521" accessibilityRole="button" accessibilityLabel={tr('View public rankings')}
              onPress={() => c.go('238:299')} style={s.ranking}>
              <Text style={s.smallAction}>{labels['666:3965']}</Text>
            </Pressable>
          </View>
        </View>
        <Pressable testID="666:3961" accessibilityRole="button" onPress={actions['666:3961']} style={s.textButton}>
          <Text style={s.linkText}>{labels['666:3961']}</Text>
        </Pressable>
        <LanguageSettings />
        <View style={s.stats}>
          {(
            [
              ['759:523', 'Eco points', labels['666:3967'], '263:2756'],
              ['759:548', 'Streak', labels['666:3969'], '670:5000'],
              ['profile-cleanups', 'Cleanups', labels['666:3971'], '311:1412'],
            ] as const
          ).map(([node, label, value, route]) => (
            <Pressable
              key={node}
              testID={node}
              accessibilityRole="button"
              onPress={() => {
                if (node === 'profile-cleanups') {
                  c.setValue('historyKind', 'Event check-ins');
                  c.setValue('historyPeriod', 'All time');
                }
                c.go(route);
              }}
              style={s.stat}
            >
              <Text style={s.statValue}>{value}</Text>
              <Text style={s.statLabel}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
        {!c.binding.hidden.has('737:908') && (
          <Pressable
            accessibilityRole="button"
            testID="737:908"
            onPress={() => c.go('722:6967')}
            style={s.textButton}
          >
            <Text style={s.linkText}>{tr('Go to Admin Dashboard')}</Text>
          </Pressable>
        )}
        <View style={s.sectionHead}>
          <Text accessibilityRole="header" style={s.heading}>
            {tr('Your impact')}
          </Text>
          <Pressable
            testID="721:239"
            accessibilityRole="button"
            onPress={() => c.go('311:1280')}
            style={s.textButton}
          >
            <Text style={s.linkText}>{tr('Impact overview')}</Text>
          </Pressable>
        </View>
        <View style={s.impactRow}>
          {(
            [
              [
                'Waste at your cleanups',
                c.user && !data.hasCleanupReadings ? loading ? '…' : '—' : teamWeight,
                require('../../../../assets/figma/mobile/9ec7f.svg'),
              ],
              [
                'Wildlife reports',
                labels['666:3986'],
                require('../../../../assets/figma/mobile/ad9d0.svg'),
              ],
              ['Cleanups', labels['666:3992'], require('../../../../assets/figma/mobile/6c2c9.svg')],
            ] as const
          ).map(([name, value, icon]) => (
            <View key={name} style={s.metric} testID={'impact-' + name}>
              <Image
                source={icon}
                contentFit="contain"
                accessible={false}
                style={{ width: 21, height: 18 }}
              />
              <Text style={s.metricValue}>{value}</Text>
              <Text style={s.caption}>{tr(name)}</Text>
            </View>
          ))}
        </View>
        <Pressable
          testID="721:240"
          accessibilityRole="button"
          onPress={() => c.go('311:488')}
          style={[s.textButton, { alignSelf: 'flex-end' }]}
        >
          <Text style={s.linkText}>{tr('View network impact')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('View levels and rewards')}
          onPress={() => c.go('240:442')}
          style={s.level}
        >
          <Image
            source={require('../../../../assets/figma/mobile/1f702.svg')}
            accessible={false}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          <Image
            source={require('../../../../assets/figma/mobile/2d12f.svg')}
            accessible={false}
            contentFit="contain"
            style={s.levelHalo}
          />
          <Image
            source={require('../../../../assets/figma/mobile/73988.svg')}
            accessible={false}
            contentFit="contain"
            style={s.levelSun}
          />
          <View style={s.levelMedal}>
            <Image
              source={require('../../../../assets/figma/mobile/a2500.svg')}
              accessible={false}
              style={StyleSheet.absoluteFill}
            />
            <Image
              source={require('../../../../assets/figma/mobile/09008.svg')}
              accessible={false}
              style={{ width: 25, height: 25 }}
            />
          </View>
          <View style={s.copy}>
            {ready ? <>
              <Text accessibilityLiveRegion="polite" style={s.levelMeta}>
                {c.values.unlockedLevel ? tr('Level {number} unlocked', { number: c.values.unlockedLevel }) : labels['721:371']}
              </Text>
              <Text style={s.levelName}>{labels['721:372']}</Text>
              <Text style={s.levelMeta}>{labels['721:373']}</Text>
              <View style={{ height: 6, marginVertical: 4 }}>{c.binding.replacements['721:374']}</View>
              <Text style={s.levelMeta}>{labels['721:376']}</Text>
            </> : <Text style={s.levelMeta}>{tr(loading ? 'Loading level…' : 'Level unavailable')}</Text>}
          </View>
        </Pressable>
        <ProfileImpactChart readings={weighed} />
        <Text accessibilityRole="header" style={s.heading}>
          {tr('Badges & achievements')}
        </Text>
        {highlights.map((badge) => (
          <Pressable
            key={badge.title}
            accessibilityRole="button"
            accessibilityLabel={tr(badge.title)}
            onPress={() => {
              c.setValue('badgeTitle', badge.title);
              c.go('670:4529');
            }}
            style={s.highlight}
          >
            <View style={s.medal}>
              <BadgeMedal badge={badge} />
            </View>
            <View style={s.copy}>
              <Text style={s.highlightTitle}>{tr(badge.title)}</Text>
              <Text style={s.caption}>
                {badgeProgress(badge, metrics) === badge.target ? tr('Earned') : tr(badge.goal)}
              </Text>
            </View>
          </Pressable>
        ))}
        <Text accessibilityRole="header" style={[s.heading, s.journeyHeading]}>
          {tr('Your journey')}
        </Text>
        {shortcuts.map(({ id, title, subtitle, open }) => (
          <Pressable key={id} accessibilityRole="button" testID={id} onPress={open} style={s.row}>
            <Image
              source={require('../../../../assets/figma/mobile/a54be.svg')}
              accessible={false}
              contentFit="fill"
              style={StyleSheet.absoluteFill}
            />
            <View style={s.copy}>
              <Text style={s.rowTitle}>{tr(title)}</Text>
              <Text style={s.caption}>{tr(subtitle)}</Text>
            </View>
            <Image
              source={require('../../../../assets/figma/mobile/6e0d0.svg')}
              accessible={false}
              contentFit="contain"
              style={s.chevron}
            />
          </Pressable>
        ))}
      </FlowSection>
      <Footer top={751} />
    </Frame>
  );
}

const s = StyleSheet.create({
  identity: { backgroundColor: '#eef9fc', padding: 14, gap: 12, borderRadius: 20 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, overflow: 'hidden',
    backgroundColor: '#cce8f0', alignItems: 'center', justifyContent: 'center' },
  memberName: { fontSize: 22, lineHeight: 26, fontFamily: 'AfacadFlux_700Bold', color: '#103345' },
  metadata: { color: '#426171', fontSize: 16, lineHeight: 21, fontFamily: 'AfacadFlux_400Regular' },
  bio: { color: '#213e4d', fontSize: 17, lineHeight: 23, fontFamily: 'AfacadFlux_400Regular' },
  interests: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  interest: { maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: '#d5edf4' },
  actions: { flexWrap: 'wrap', gap: 8, flexDirection: 'row' },
  edit: { flexGrow: 1, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center',
    borderRadius: 15, backgroundColor: '#006f86' },
  editLabel: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, textAlign: 'center', color: '#fff' },
  smallAction: { fontSize: 16, textAlign: 'center', fontFamily: 'AfacadFlux_600SemiBold', color: '#20485d' },
  ranking: { minHeight: 44, flexGrow: 1, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 15,
    borderWidth: 1, borderColor: '#abcbd5', backgroundColor: '#fff' },
  share: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#c9d5de',
  },
  stat: {
    flex: 1,
    minWidth: 75,
    minHeight: 62,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  statValue: { color: '#08758e', fontFamily: 'AfacadFlux_700Bold', fontSize: 18, textAlign: 'center' },
  statLabel: {
    color: '#4a6678',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  sectionHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  textButton: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#086c84' },
  impactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metric: {
    flex: 1,
    minWidth: 78,
    minHeight: 82,
    padding: 11,
    gap: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#b9d6df',
    backgroundColor: '#e8f5f8',
  },
  metricValue: { color: '#103d50', fontFamily: 'AfacadFlux_700Bold', fontSize: 19, lineHeight: 23 },
  level: {
    minHeight: 115,
    padding: 17,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  levelHalo: { position: 'absolute', top: -25, right: -20, width: 100, height: 100 },
  levelSun: { position: 'absolute', top: -1, right: 2, width: 44, height: 44 },
  levelMedal: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  levelMeta: { fontFamily: 'AfacadFlux_500Medium', fontSize: 15, lineHeight: 19, color: '#164353' },
  levelName: { fontFamily: 'AfacadFlux_700Bold', fontSize: 23, lineHeight: 28, color: '#092e3c' },
  heading: { fontFamily: 'AfacadFlux_700Bold', color: '#091727', fontSize: 23, lineHeight: 29 },
  highlight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    minHeight: 72,
    backgroundColor: '#edfbff',
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 10,
  },
  medal: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    padding: 5,
    backgroundColor: '#a5e0f2',
  },
  highlightTitle: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#213e51' },
  copy: { flex: 1, gap: 2 },
  journeyHeading: { marginTop: 6 },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 48,
  },
  rowTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 20, color: '#091727' },
  caption: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: '#4a6678' },
  chevron: { width: 7, height: 12 },
});
