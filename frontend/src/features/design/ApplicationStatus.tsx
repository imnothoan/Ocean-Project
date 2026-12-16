import { tr, uiLocale } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Frame } from './components';
import { FlowSection, useLiveData } from './live';
import type { VolunteerApplication } from './volunteer';

// Recruit notices in the inbox: requirements (Q-38) when there is no application
// yet, otherwise this status screen (Q-40) whatever the application's status.
export function applicationPage(mine?: VolunteerApplication) {
  return !mine ? '1335:4001' : '1335:4104';
}

type StepState = 'done' | 'current' | 'waiting' | 'approved' | 'rejected';

const badges: Record<StepState, { label: string; bg: string; color: string }> = {
  done: { label: 'Completed', bg: '#ecfdf5', color: '#178b72' },
  current: { label: 'In progress', bg: '#f0f9ff', color: '#0186a8' },
  waiting: { label: 'Pending', bg: '#8080801a', color: '#5f656a' },
  approved: { label: 'Approved', bg: '#ecfdf5', color: '#178b72' },
  rejected: { label: 'Rejected', bg: '#fdecea', color: '#c2413b' },
};

const when = (value: string) =>
  new Date(value).toLocaleString(uiLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

function StepIcon({ state }: { state: StepState }) {
  if (state === 'current')
    return (
      <View style={s.ring}>
        <View style={s.ringInner} />
      </View>
    );
  if (state === 'rejected')
    return (
      <View style={s.rejected}>
        <Text style={s.rejectedMark}>✕</Text>
      </View>
    );
  return (
    <Image
      accessible={false}
      source={
        state === 'waiting'
          ? require('../../../assets/figma/mobile/application-dots.svg')
          : require('../../../assets/figma/mobile/application-check.svg')
      }
      contentFit="contain"
      style={s.icon}
    />
  );
}

export function ApplicationStatus() {
  const { c, data, loading } = useLiveData();
  const mine = data.applications.find((a) => a.user_id === c.user?.id);
  const approved = mine?.status === 'approved';
  const decided = !!mine && mine.status !== 'pending';
  const reviewed = mine?.reviewed_at ? when(mine.reviewed_at) : '';

  const title = !mine
    ? loading
      ? tr('Loading application…')
      : tr('No application yet')
    : mine.status === 'pending'
      ? tr('Your application is in progress')
      : approved
        ? tr('Your application is approved')
        : tr('Your application was not approved');
  const body = !mine
    ? tr('Check the requirements and apply to become a volunteer.')
    : mine.status === 'pending'
      ? tr(
          "We've received your information and are reviewing it. We'll keep you updated every step of the way.",
        )
      : approved
        ? tr('Congratulations! You are now a volunteer. Start your training to get ready.')
        : tr('Your application decision is available.');

  const steps: { title: string; detail: string; state: StepState }[] = mine
    ? [
        { title: 'Application submitted', detail: when(mine.submitted_at), state: 'done' },
        { title: 'Documents verified', detail: when(mine.submitted_at), state: 'done' },
        {
          title: 'Under review',
          detail: decided ? reviewed : tr('Waiting for a reviewer'),
          state: decided ? 'done' : 'current',
        },
        {
          title: 'Decision',
          detail: decided ? reviewed : tr("We'll notify you soon"),
          state: decided ? (approved ? 'approved' : 'rejected') : 'waiting',
        },
      ]
    : [];

  const label = approved
    ? (mine.lessons || 0) > 0
      ? 'Continue training'
      : 'Start training'
    : mine
      ? 'Back to inbox'
      : 'Check eligibility';
  // pushFrame() pops back to 230:2075 when it is already in the stack (e.g. the
  // previous screen), so this never stacks a second inbox; otherwise it opens one.
  const openInbox = () => c.go('230:2075');

  return (
    <Frame
      toolbar={{ title: tr('Application status'), back: c.back }}
      id={c.id}
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={120} padding={17}>
        <View style={s.hero}>
          <Image
            accessible={false}
            source={require('../../../assets/figma/mobile/application-hero.svg')}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          <View style={s.heroCopy}>
            <Text accessibilityRole="header" style={s.heroTitle}>
              {title}
            </Text>
            <Text style={s.heroBody}>{body}</Text>
          </View>
          <Image
            accessible={false}
            source={require('../../../assets/figma/mobile/application-art.svg')}
            contentFit="contain"
            style={s.art}
          />
        </View>

        {mine && (
          <View style={s.card}>
            <Text accessibilityRole="header" style={s.heading}>
              {tr('Application progress')}
            </Text>
            <View>
              {steps.map((step, i) => {
                const next = steps[i + 1];
                const badge = badges[step.state];
                return (
                  <View
                    key={step.title}
                    style={s.step}
                    accessible
                    accessibilityLabel={[tr(step.title), step.detail, tr(badge.label)].join(', ')}
                  >
                    <View style={s.rail}>
                      <StepIcon state={step.state} />
                      {next && (
                        <View style={[s.line, next.state === 'waiting' && s.lineDashed]} />
                      )}
                    </View>
                    <View style={[s.copy, next && s.copySpaced]}>
                      <Text style={s.title}>{tr(step.title)}</Text>
                      <Text style={s.body}>{step.detail}</Text>
                    </View>
                    <Text style={[s.badge, { backgroundColor: badge.bg, color: badge.color }]}>
                      {tr(badge.label)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <View style={s.help}>
          <Image
            accessible={false}
            source={require('../../../assets/figma/mobile/application-help.svg')}
            contentFit="contain"
            style={s.icon}
          />
          <View style={s.copy}>
            <Text style={s.title}>{tr('Need help?')}</Text>
            <Text style={s.body}>
              {tr('Feel free to contact our support team if you have any questions.')}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [s.cta, pressed && s.pressed]}
          onPress={() =>
            approved ? c.go('1335:4216') : mine ? openInbox() : c.go('1335:4001')
          }
        >
          <Text style={s.ctaText}>{tr(label)}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  hero: {
    minHeight: 215,
    marginHorizontal: -4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 34,
    paddingBottom: 52,
    paddingLeft: 26,
    paddingRight: 8,
    gap: 4,
  },
  heroCopy: { flex: 1, minWidth: 0, gap: 8 },
  heroTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 23, color: '#fff' },
  heroBody: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: '#fff' },
  art: { width: 120, height: 113, marginTop: -8 },
  card: {
    padding: 20,
    gap: 18,
    backgroundColor: '#fff',
    borderColor: '#00000033',
    borderWidth: 0.8,
    borderRadius: 24,
    boxShadow: '0 4px 4px #0000001a',
  },
  heading: { color: '#393e43', fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  rail: { width: 30, alignItems: 'center', alignSelf: 'stretch' },
  icon: { width: 30, height: 30 },
  ring: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#43b9dc',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#a5e0f2' },
  rejected: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#c2413b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectedMark: { color: '#fff', fontFamily: 'AfacadFlux_700Bold', fontSize: 14 },
  line: { flex: 1, width: 0, minHeight: 18, marginVertical: 4, borderLeftWidth: 1, borderColor: '#73787d' },
  lineDashed: { borderStyle: 'dashed' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  copySpaced: { paddingBottom: 22 },
  title: { color: '#393e43', fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20 },
  body: { color: '#59656e', fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 17 },
  badge: {
    marginTop: 1,
    borderRadius: 10,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 12,
  },
  help: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderColor: '#00000033',
    borderWidth: 0.4,
    borderRadius: 24,
    boxShadow: '0 4px 4px #0000001a',
  },
  cta: {
    minHeight: 56,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
    padding: 12,
    borderRadius: 24,
  },
  pressed: { opacity: 0.85 },
  ctaText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#093944', textAlign: 'center' },
});
