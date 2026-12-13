import { Mark } from '../CommunityKit';
import { foam } from '../CitizenKit';
import { colors } from '../../../theme/tokens';
import { ProfileCard, ProfileExport } from '../ProfileCard';
import { BrandHeader } from '../ScreenHeader';
import { tr, trCount } from '../../../i18n/messages';
import { LanguageSettings } from '../LanguageSettings';
import { ProfileImpactChart } from '../ProfileImpactChart';
import { regionalWeighIns, weightText } from '../impactMeasurements';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { FlowSection, useLiveData } from '../live';
import { Footer, Frame } from '../components';

// High Fidelity 2.0 · 7850:843
export function Frame10UiMyProfileEcoImpactScreen() {
  const { c, data, loading } = useLiveData();
  const { labels, actions } = c.binding;
  const { width, fontScale } = useWindowDimensions();
  const stack = width / fontScale < 390;
  const attended = new Set(data.checkins.map((row) => row.event_id));
  const weighed = regionalWeighIns(
    data.recaps,
    data.events.filter((event) => attended.has(event.id)),
  );
  const teamWeight =
    c.user && !data.hasCleanupReadings
      ? loading
        ? '…'
        : '—'
      : weighed.length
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
      title: 'Browse guides',
      subtitle: c.user
        ? trCount(data.saved.length, '{count} saved guide', '{count} saved guides')
        : 'Waste, wildlife and green living',
      open: () => {
        c.setValue('knowledgeView', '');
        c.setValue('knowledgeQuery', '');
        c.go('244:550');
      },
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
        <LanguageSettings />
        <View style={s.sectionHead}>
          <Text accessibilityRole="header" style={s.heading}>
            {tr('Your impact')}
          </Text>
          <Pressable
            testID="721:239"
            accessibilityLabel={tr('Impact overview')}
            accessibilityRole="button"
            onPress={() => c.go('311:1280')}
            style={s.textButton}
          >
            <Text style={s.linkText}>{tr('Overview')} ›</Text>
          </Pressable>
        </View>
        <View testID="profile-impact" style={[s.impactRow, stack && s.impactList]}>
          {(
            [
              [
                'Waste at your cleanups',
                teamWeight,
                require('../../../../assets/figma/mobile/9ec7f.svg'),
              ],
              [
                'Wildlife reports',
                labels['666:3986'],
                require('../../../../assets/figma/mobile/dc271.svg'),
              ],
              [
                'Cleanups',
                labels['666:3992'],
                require('../../../../assets/figma/mobile/6c2c9.svg'),
              ],
            ] as const
          ).map(([name, value, icon]) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={
                tr(name) +
                ', ' +
                (name === 'Waste at your cleanups' && value === '—' ? tr('Not weighed') : value)
              }
              style={({ pressed }) => [
                s.metric,
                stack ? s.metricLine : s.metricTile,
                pressed && s.metricPressed,
              ]}
              testID={name === 'Cleanups' ? 'profile-cleanups' : 'impact-' + name}
              onPress={() => {
                if (name === 'Cleanups') {
                  c.setValue('historyKind', 'Event check-ins');
                  c.setValue('historyPeriod', 'All time');
                  c.go('311:1412');
                } else c.go(name === 'Wildlife reports' ? '230:1379' : '311:1280');
              }}
            >
              <Image
                source={icon}
                contentFit="contain"
                accessible={false}
                style={{ width: 24, height: 21 }}
                tintColor={colors.primary}
              />
              {!stack && (
                <Text style={[s.metricValue, value === tr('Not weighed') && s.unmeasured]}>
                  {value}
                </Text>
              )}
              <Text style={[s.caption, stack && s.lineCaption]}>
                {tr(
                  name === 'Waste at your cleanups'
                    ? 'Waste collected'
                    : name === 'Wildlife reports'
                      ? 'Species reports'
                      : name,
                )}
              </Text>
              {stack && <Text style={[s.metricValue, s.lineValue]}>{value}</Text>}
            </Pressable>
          ))}
        </View>

        <Text accessibilityRole="header" style={[s.heading, s.journeyHeading]}>
          {tr('Your journey')}
        </Text>
        {shortcuts.map(({ id, title, subtitle, open }) => (
          <Pressable key={id} accessibilityRole="button" testID={id} onPress={open} style={s.row}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: foam,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {id === '721:348' ? (
                <Mark name="clock" size={23} color={colors.primary} />
              ) : (
                <Image
                  source={
                    id === '721:342'
                      ? require('../../../../assets/figma/mobile/66694.svg')
                      : id === '721:354'
                        ? require('../../../../assets/figma/mobile/66829.svg')
                        : id === '721:360'
                          ? require('../../../../assets/figma/mobile/f15be.svg')
                          : require('../../../../assets/figma/mobile/6c2c9.svg')
                  }
                  accessible={false}
                  contentFit="contain"
                  tintColor={colors.primary}
                  style={{ width: 23, height: 23 }}
                />
              )}
            </View>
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
        <Pressable
          testID="721:240"
          accessibilityRole="button"
          onPress={() => c.go('311:488')}
          style={[s.textButton, { alignSelf: 'flex-end' }]}
        >
          <Text style={s.linkText}>{tr('View network impact')}</Text>
        </Pressable>
        <ProfileImpactChart readings={weighed} />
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
    backgroundColor: colors.aqua,
    paddingHorizontal: 14,
  },
  signInText: {
    color: colors.navy,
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
  impactRow: { flexDirection: 'row', gap: 7 },
  impactList: { flexDirection: 'column' },
  metric: {
    backgroundColor: '#EDFBFF',
    borderWidth: 1,
    borderColor: '#CADBE2',
    borderRadius: 12,
    padding: 10,
    gap: 5,
  },
  metricTile: { flex: 1, minWidth: 0, paddingHorizontal: 8, alignItems: 'flex-start' },
  metricLine: { flexDirection: 'row', minHeight: 48, gap: 10, alignItems: 'center' },
  metricPressed: { backgroundColor: '#BCE5EC' },
  metricValue: {
    color: '#102435',
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 20,
    lineHeight: 25,
  },
  lineValue: { flexShrink: 1 },
  unmeasured: { fontSize: 18 },
  lineCaption: { flex: 1 },
  heading: { fontFamily: 'AfacadFlux_700Bold', color: '#102435', fontSize: 21, lineHeight: 26 },
  copy: { flex: 1, gap: 2 },
  journeyHeading: { marginTop: 6 },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 12,
    minHeight: 48,
  },
  rowTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 22, color: '#091727' },
  caption: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: colors.ink },
  chevron: { width: 7, height: 12 },
});
