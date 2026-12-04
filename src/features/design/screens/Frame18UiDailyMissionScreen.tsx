import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, trCount, uiLocale } from '../../../i18n/messages';
import { dayStreak, levelFor, lifetimeXp, memberActivity, missionDay } from '../activity';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { ProgressTrack } from '../BadgeCollection';
import { FlowSection, useLiveData } from '../live';

const zone = 'Asia/Ho_Chi_Minh';
const weekday = (date: Date) =>
  date.toLocaleDateString(uiLocale(), { weekday: 'short', timeZone: zone });

// Figma 670:5000. Each row reflects the signed-in member's dated activity.
export function Frame18UiDailyMissionScreen() {
  const { c, data, loading } = useLiveData();
  const today = missionDay(new Date());
  const ready = !c.user || data.earnings !== null;
  const xp = lifetimeXp(data.earnings);
  const activity = memberActivity(data, c.user?.id);
  const dates = new Set(activity.filter((a) => a.points > 0).map((a) => missionDay(new Date(a.date))));
  const mine = (data.earnings ?? []).filter((e) => missionDay(new Date(e.earned_at)) === today);
  const earned = (kind: string) => mine.some((e) => e.kind === kind);
  const pending =
    !!c.user &&
    data.reports.some(
      (r) =>
        r.owner_id === c.user?.id &&
        ['submitted', 'reviewing'].includes(r.status) &&
        missionDay(new Date(r.created_at)) === today,
    );
  const weekStart = new Date(today + 'T12:00:00+07:00');
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => new Date(weekStart.getTime() + i * 86400000));
  const firstDay = missionDay(weekStart);
  const attendedThisWeek = (data.earnings ?? []).some(
    (e) => e.kind === 'checkin' && missionDay(new Date(e.earned_at)) >= firstDay,
  );
  const missions = [
    {
      id: '670:5053',
      title: 'Report one waste spot',
      detail: 'Earn 30 XP when a report is resolved.',
      amount: 30,
      image: require('../../../../assets/figma/mobile/0c1a6.svg'),
      done: earned('report'),
      pending: pending && !earned('report'),
      action: earned('report') || pending ? 'My reports' : 'Report',
      route: earned('report') || pending ? '230:1379' : '230:1093',
    },
    {
      id: '670:5058',
      title: 'Sorting quiz',
      detail: 'One correct quiz earns 10 XP each day.',
      amount: 10,
      image: require('../../../../assets/figma/mobile/e9c6c.svg'),
      done: earned('sorting'),
      action: 'Open quiz',
      route: '682:5716',
    },
    {
      id: '670:5072',
      title: 'Support 3 community posts',
      detail: tr('Like or comment · {value} / 3', {
        value: earned('support') ? 3 : Math.min(3, data.supportedToday),
      }),
      amount: 10,
      image: require('../../../../assets/figma/mobile/56a35.svg'),
      done: earned('support'),
      action: 'Community',
      route: '101:2769',
    },
    {
      id: '670:5081',
      title: 'Attend a community cleanup',
      detail: 'Earn 50 XP when you check in at the event.',
      amount: 50,
      image: require('../../../../assets/figma/mobile/2e0f9.svg'),
      done: earned('checkin'),
      action: 'Events',
      route: '258:426',
    },
  ];
  const done = missions.filter((m) => m.done).length;
  return (
    <Frame id="670:5000" width={393} height={852} background="#fff">
      <Surface node="670:5002" box={[96, 69, 201, 43]} fill="#a5e0f2" radius={20} />
      <Copy
        node="670:5009"
        box={[98, 77, 197, 27]}
        text="Daily mission"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#294858',
          textAlign: 'center',
        }}
      />
      <Artwork
        node="670:5003"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/b0dc5.svg')}
      />
      <Link node="670:5003" box={[23, 69, 43, 43]} to="back" label="Back" />
      <FlowSection top={132}>
        <View style={s.hero}>
          <Image
            source={require('../../../../assets/figma/mobile/d140f.svg')}
            accessible={false}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
          <View style={s.head}>
            <View style={s.copy}>
              <Text style={s.body}>{tr('YOUR STREAK')}</Text>
              <Text style={s.total}>
                {ready ? trCount(dayStreak(activity), '{count} day', '{count} days') : '…'}
              </Text>
            </View>
            <Image
              source={require('../../../../assets/figma/mobile/1cac4.svg')}
              accessible={false}
              style={s.medallion}
            />
            <Image
              source={require('../../../../assets/figma/mobile/5625d.svg')}
              accessible={false}
              style={s.fire}
            />
          </View>
          <Text style={s.body}>
            {ready
              ? tr('{done} of 4 activities complete', { done })
              : tr(loading ? 'Loading level…' : 'Level unavailable')}
          </Text>
          {ready && (
            <Pressable
              accessibilityRole="button"
              testID="mission-level"
              onPress={() => c.go('670:5193')}
              style={s.levelLink}
            >
              <Text accessibilityLiveRegion="polite" style={s.credit}>
                {tr(
                  c.values.unlockedLevel
                    ? 'Level {number} unlocked · {points} XP'
                    : 'Level {number} · {points} XP',
                  { number: levelFor(xp).number, points: xp.toLocaleString(uiLocale()) },
                )}{' '}
                ›
              </Text>
            </Pressable>
          )}
          <View style={s.days}>
            {days.map((date) => {
              const key = missionDay(date);
              return (
                <View key={key} style={s.day}>
                  <View style={[s.dot, dates.has(key) && s.checked, key === today && s.today]}>
                    <Text style={s.mark}>{dates.has(key) ? '✓' : ''}</Text>
                  </View>
                  <Text style={s.dayLabel}>{weekday(date)}</Text>
                </View>
              );
            })}
          </View>
        </View>
        <Text accessibilityRole="header" style={s.title}>
          {tr("Today's missions")}
        </Text>
        <Text style={s.body}>{tr('Daily missions reset at midnight in Vietnam.')}</Text>
        {missions.map((m) => (
          <Pressable
            key={m.id}
            testID={m.id}
            accessibilityRole="button"
            onPress={() => {
              if (m.route === '682:5716') c.setValue('quizAnswer', '');
              c.go(m.route);
            }}
            style={({ pressed }) => [s.card, m.done && s.done, pressed && s.pressed]}
          >
            <Image source={m.image} accessible={false} contentFit="contain" style={s.icon} />
            <View style={s.copy}>
              <Text style={s.name}>{tr(m.title)}</Text>
              <Text style={s.body}>{tr(m.detail)}</Text>
              <Text style={s.credit}>
                {!ready
                  ? '…'
                  : m.done
                    ? tr('Earned · {points} XP', { points: m.amount })
                    : m.pending
                      ? tr('Awaiting review')
                      : tr(m.action) + ' ›'}
              </Text>
            </View>
          </Pressable>
        ))}
        <Text accessibilityRole="header" style={s.title}>
          {tr('Weekly challenge')}
        </Text>
        <Pressable accessibilityRole="button" onPress={() => c.go('258:906')} style={s.card}>
          <Image
            source={require('../../../../assets/figma/mobile/de46a.svg')}
            accessible={false}
            style={s.icon}
          />
          <View style={s.copy}>
            <Text style={s.name}>{tr('Attend a community cleanup')}</Text>
            <Text style={s.body}>
              {ready
                ? tr(attendedThisWeek ? 'Checked in this week' : 'Check in at one cleanup this week.')
                : '…'}
            </Text>
            <View style={{ height: 6, marginTop: 4 }}>
              <ProgressTrack fraction={attendedThisWeek ? 1 : 0} track="#d3e6ea" fill="#17667a" />
            </View>
          </View>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  hero: { padding: 16, gap: 8, borderRadius: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center' },
  levelLink: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#fff',
  },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  medallion: { width: 44, height: 44 },
  fire: { width: 16, height: 21, position: 'absolute', right: 14 },
  total: { fontSize: 28, fontFamily: 'AfacadFlux_700Bold', color: '#182e3b' },
  days: { flexDirection: 'row', paddingTop: 5 },
  day: { flex: 1, alignItems: 'center', gap: 3 },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#6b8690',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: '#13677b' },
  today: { borderWidth: 2, borderColor: '#173b48' },
  mark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  dayLabel: { fontSize: 13, color: '#193d4b' },
  title: { marginTop: 6, fontSize: 21, fontFamily: 'AfacadFlux_700Bold', color: '#153647' },
  card: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    minHeight: 88,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#c6dce2',
    backgroundColor: '#f7fbfc',
  },
  done: { backgroundColor: '#e3f3ed', borderColor: '#a3cdbb' },
  pressed: { backgroundColor: '#d6eaef' },
  icon: { width: 40, height: 40 },
  name: { fontSize: 18, lineHeight: 22, fontFamily: 'AfacadFlux_700Bold', color: '#193a49' },
  body: { fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_500Medium', color: '#34505b' },
  credit: { fontSize: 15, lineHeight: 19, fontFamily: 'AfacadFlux_700Bold', color: '#096278' },
});
