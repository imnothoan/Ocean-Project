import { tr, trCount } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlowSection, useLiveData } from './live';
import { ProgressTrack } from './BadgeCollection';

const benefits = [
  {
    title: 'Handle reports',
    text: 'Accept and verify reports near you.',
    icon: require('../../../assets/figma/mobile/db55f.svg'),
  },
  {
    title: 'Create events',
    text: 'Bring people together for cleanups and rescues.',
    icon: require('../../../assets/figma/mobile/3be87.svg'),
  },
  {
    title: 'Earn recognition',
    text: 'Collect badges and certificates for your contribution.',
    icon: require('../../../assets/figma/mobile/a7b4d.svg'),
  },
];

export function VolunteerRequirements() {
  const { c, data, loading } = useLiveData();
  const mine = data.applications.find((row) => row.user_id === c.user?.id);
  const verified = data.reports.filter(
    (row) => row.owner_id === c.user?.id && row.status === 'resolved',
  ).length;
  const eligible = verified >= 3;
  const remaining = Math.max(0, 3 - verified);
  const pending = !!c.user && loading && !mine && !eligible;
  const action = mine
    ? tr('View application')
    : eligible
      ? tr('Apply to volunteer')
      : trCount(remaining, '{count} more report to unlock', '{count} more reports to unlock');
  return (
    <FlowSection top={120} padding={17}>
      <View style={s.hero}>
        <Image
          accessible={false}
          source={require('../../../assets/figma/mobile/f645a.svg')}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
        />
        <View style={s.ribbon}>
          <Image
            accessible={false}
            source={require('../../../assets/figma/mobile/be6df.svg')}
            style={{ width: 16, height: 16 }}
          />
          <Text style={s.ribbonLabel}>{tr('Your community needs you')}</Text>
        </View>
        <Text accessibilityRole="header" style={s.heroTitle}>
          {tr('Lead cleanups.\nProtect the coast.')}
        </Text>
        <Text style={s.heroBody}>
          {tr('Verify reports, organize local events and help your community protect the ocean.')}
        </Text>
      </View>
      <View style={s.benefits}>
        <Image
          source={require('../../../assets/figma/mobile/69f4c.svg')}
          accessible={false}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
        />
        <Text style={s.heading}>{tr('What you get')}</Text>
        {benefits.map(({ title, text, icon }, index) => (
          <View key={title} style={s.row}>
            <Text style={s.index}>{'0' + (index + 1)}</Text>
            <Image accessible={false} source={icon} style={s.benefitIcon} contentFit="contain" />
            <View style={s.copy}>
              <Text style={s.title}>{tr(title)}</Text>
              <Text style={s.body}>{tr(text)}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={s.requirements}>
        <View style={s.header}>
          <Text style={s.heading}>{tr('Requirements')}</Text>
          <Text style={s.pill}>
            {mine
              ? tr(mine.status).toUpperCase()
              : pending
                ? tr('CHECKING')
                : eligible
                  ? tr('READY')
                  : trCount(remaining, '{count} STEP LEFT', '{count} STEPS LEFT')}
          </Text>
        </View>
        <View style={s.row}>
          <Image
            accessible={false}
            source={
              mine
                ? require('../../../assets/figma/mobile/e7ebf.svg')
                : require('../../../assets/figma/mobile/139ac.svg')
            }
            contentFit="contain"
            style={s.statusIcon}
          />
          <View style={s.copy}>
            <Text style={s.title}>{tr('Age 18 or older')}</Text>
            <Text style={s.body}>
              {mine
                ? tr('Verified on your application.')
                : tr('Enter your date of birth when you apply.')}
            </Text>
          </View>
        </View>
        <View style={s.row}>
          <Image
            accessible={false}
            source={
              eligible
                ? require('../../../assets/figma/mobile/e7ebf.svg')
                : require('../../../assets/figma/mobile/139ac.svg')
            }
            contentFit="contain"
            style={s.statusIcon}
          />
          <View style={s.copy}>
            <Text style={s.title}>
              {pending
                ? tr('Checking verified reports…')
                : tr('Valid reports: {value} of 3', { value: Math.min(3, verified) })}
            </Text>
            <Text style={s.body}>
              {eligible
                ? tr('Report requirement met.')
                : trCount(
                    remaining,
                    'Send {count} more report that gets verified',
                    'Send {count} more reports that get verified',
                  )}
            </Text>
            {!pending && (
              <View style={s.track}>
                <ProgressTrack fraction={verified / 3} fill="#178b72" track="#d8efe9" />
              </View>
            )}
          </View>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={pending}
        testID="1335:4069"
        onPress={() =>
          c.go(
            mine
              ? mine.status === 'approved'
                ? '1335:4216'
                : '1335:4104'
              : eligible
                ? '1335:4347'
                : '230:1379',
          )
        }
        style={s.cta}
      >
        <Text style={s.buttonText}>{pending ? tr('Checking requirements…') : action}</Text>
      </Pressable>
    </FlowSection>
  );
}
const s = StyleSheet.create({
  hero: { zIndex: 1, minHeight: 250, paddingTop: 32, paddingHorizontal: 25, paddingBottom: 65, gap: 8 },
  ribbon: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#e4f6f6',
  },
  ribbonLabel: { flexShrink: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 13, color: '#264650' },
  heroTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 24, lineHeight: 27, color: '#083d4a' },
  heroBody: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: '#123e48' },
  benefits: { marginTop: -54, paddingTop: 68, paddingBottom: 22, paddingHorizontal: 24, gap: 14 },
  requirements: {
    marginHorizontal: 4,
    marginTop: 8,
    padding: 20,
    gap: 18,
    backgroundColor: '#fff',
    borderColor: '#e3e6e8',
    borderWidth: 1,
    borderRadius: 16,
    boxShadow: '0 3px 4px #00000014',
  },
  heading: { color: '#393e43', fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22 },
  title: { color: '#393e43', fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 19 },
  body: { color: '#59656e', fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  index: { color: '#07879b', fontFamily: 'AfacadFlux_700Bold', fontSize: 15, minWidth: 21 },
  benefitIcon: { width: 46, height: 44 },
  statusIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff1c9' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pill: {
    borderRadius: 11,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: '#fdefc0',
    color: '#87500c',
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 12,
  },
  track: { height: 5, marginTop: 6 },
  cta: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
    margin: 4,
    padding: 12,
    borderRadius: 24,
  },
  buttonText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#093944', textAlign: 'center' },
});
