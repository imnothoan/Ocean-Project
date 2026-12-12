import { colors } from '../../../theme/tokens';
import { ProfileCard, ProfileExport } from '../ProfileCard';
import { BrandHeader } from '../ScreenHeader';
import { tr, trCount } from '../../../i18n/messages';
import { LanguageSettings } from '../LanguageSettings';
import { ProfileImpactChart } from '../ProfileImpactChart';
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
  const weighed = regionalWeighIns(
    data.recaps,
    data.events.filter((event) => attended.has(event.id)),
  );
  const teamWeight = weighed.length
    ? weightText(weighed.reduce((sum, r) => sum + Number(r.total_kg), 0)) + ' kg'
    : tr('Not weighed');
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
    <Frame
      header={<BrandHeader action={<ProfileExport />} />}
      id="666:3592"
      width={393.0}
      height={1189.4}
      background={'#ffffff'}
    >
      <FlowSection top={65} padding={20}>
        <ProfileCard />
        {!c.user && (
          <Pressable
            testID="666:3961"
            accessibilityRole="button"
            onPress={actions['666:3961']}
            style={s.signIn}
          >
            <Text style={s.signInText}>{labels['666:3961']}</Text>
          </Pressable>
        )}
        <LanguageSettings />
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
                c.user && !data.hasCleanupReadings ? (loading ? '…' : '—') : teamWeight,
                require('../../../../assets/figma/mobile/9ec7f.svg'),
              ],
              [
                'Wildlife reports',
                labels['666:3986'],
                require('../../../../assets/figma/mobile/ad9d0.svg'),
              ],
              [
                'Cleanups',
                labels['666:3992'],
                require('../../../../assets/figma/mobile/6c2c9.svg'),
              ],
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
        <ProfileImpactChart readings={weighed} />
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
  signIn: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
  },
  signInText: {
    color: '#fff',
    fontSize: 17,
    textAlign: 'center',
    fontFamily: 'AfacadFlux_700Bold',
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
  heading: { fontFamily: 'AfacadFlux_700Bold', color: '#091727', fontSize: 23, lineHeight: 29 },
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
