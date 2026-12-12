import { tr } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { badges, badgeProgress, type Badge } from './badges';
import { FlowSection, useLiveData } from './live';

const artwork = [
  require('../../../assets/figma/mobile/badge-218-2621.png'),
  require('../../../assets/badges/report-guardian.png'),
  require('../../../assets/figma/mobile/badge-218-2624.png'),
  require('../../../assets/figma/mobile/badge-218-2627.png'),
  require('../../../assets/figma/mobile/badge-218-2630.png'),
  require('../../../assets/badges/community-builder.png'),
  require('../../../assets/badges/first-cleanup.png'),
  require('../../../assets/badges/field-observer.png'),
  require('../../../assets/badges/wildlife-friend.png'),
  require('../../../assets/badges/zero-waste.png'),
  require('../../../assets/badges/coast-watch.png'),
  require('../../../assets/badges/first-lesson.png'),
  require('../../../assets/badges/bookmarker.png'),
  require('../../../assets/badges/field-library.png'),
  require('../../../assets/badges/first-voice.png'),
  require('../../../assets/badges/conversation-starter.png'),
  require('../../../assets/badges/eco-mentor.png'),
  require('../../../assets/badges/community-reporter.png'),
  require('../../../assets/badges/steady-steps.png'),
  require('../../../assets/badges/ocean-regular.png'),
  require('../../../assets/badges/cleanup-veteran.png'),
  require('../../../assets/badges/ocean-advocate.png'),
  require('../../../assets/badges/first-reward.png'),
  require('../../../assets/badges/ocean-champion.png'),
];
const ink = '#091727',
  muted = '#445f71',
  blue = '#066881',
  bold = 'AfacadFlux_700Bold',
  regular = 'AfacadFlux_400Regular';
export function BadgeMedal({ badge }: { badge: Badge }) {
  const size = [0, 2, 3, 4].includes(badge.art) ? '100%' : '82%';
  return (
    <View
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 999,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#edfbff',
      }}
    >
      <Image
        accessible={false}
        source={artwork[badge.art]}
        contentFit="contain"
        style={{ width: size, height: size }}
      />
    </View>
  );
}
export function ProgressTrack({
  fraction,
  track = '#d8e7ea',
  fill = '#43c4d6',
}: {
  fraction: number;
  track?: string;
  fill?: string;
}) {
  const percent = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={{ flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: track }}
    >
      {fraction > 0 && (
        <View
          style={{
            height: '100%',
            width: `${Math.min(1, fraction) * 100}%`,
            backgroundColor: fill,
            borderRadius: 20,
          }}
        />
      )}
    </View>
  );
}
export function BadgeCollection() {
  const { c, data, loading } = useLiveData();
  const { width, fontScale } = useWindowDimensions();
  const s = Math.min(width, 600) / 393;
  const columns = width / Math.max(1, fontScale) < 345 ? 1 : 2;
  const filter = c.values.badgeCategory || 'All';
  const filtered = badges.filter((b) => filter === 'All' || b.category === filter);
  const available = !c.user || data.badgeMetrics !== null;
  const metrics = data.badgeMetrics ?? {};
  const earnedCount = (items: Badge[]) =>
    items.filter((b) => badgeProgress(b, metrics) >= b.target).length;
  const earnedTotal = earnedCount(badges);
  const next = filtered.find((b) => badgeProgress(b, metrics) < b.target);
  function open(b: Badge) {
    c.setValue('badgeTitle', b.title);
    c.go('670:4529');
  }
  return (
    <FlowSection top={125} padding={18}>
      <View style={styles.banner}>
        <Image
          source={require('../../../assets/figma/mobile/de2f0.svg')}
          accessible={false}
          contentFit="fill"
          style={styles.background}
        />
        <Image
          source={require('../../../assets/figma/mobile/99c5d.svg')}
          accessible={false}
          style={styles.sun}
        />
        <Text style={styles.eyebrow}>{tr('YOUR ECO JOURNEY')}</Text>
        <Text style={styles.total} accessibilityLiveRegion="polite">
          {available
            ? tr('{earned} of {length} badges', { earned: earnedTotal, length: badges.length })
            : tr(loading ? 'Loading…' : 'Records unavailable')}
        </Text>
        <Text style={styles.hint}>{tr('Learn, report and attend events to earn badges.')}</Text>
        {available && (
          <View style={styles.track}>
            <ProgressTrack fraction={earnedTotal / badges.length} track="#e3f6f8" fill="#0c6177" />
          </View>
        )}
      </View>
      <View style={styles.filters} accessibilityRole="radiogroup">
        {['All', 'Community', 'Cleanup', 'Knowledge'].map((category, i) => {
          const selected = category === filter;
          return (
            <Pressable
              key={category}
              testID={'218:' + (2567 + i * 2)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() => c.setValue('badgeCategory', category)}
              style={({ pressed }) => [
                styles.filter,
                width / fontScale < 395 && styles.half,
                selected && styles.active,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.filterLabel, selected && styles.selected]}>{tr(category)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
          {tr('Your badges')}
        </Text>
        {available && (
          <Text style={styles.count}>
            {tr('{length} earned', { length: earnedCount(filtered) })}
          </Text>
        )}
      </View>
      <View style={{ gap: 10 * s }}>
        {Array.from({ length: Math.ceil(filtered.length / columns) }, (_, row) => (
          <View key={row} style={{ gap: 9 * s }}>
            {row * columns === 6 && next && available && (
              <Pressable
                accessibilityRole="button"
                onPress={() => open(next)}
                style={{
                  borderWidth: 1,
                  borderColor: '#c9d5de',
                  borderRadius: 14 * s,
                  padding: 14 * s,
                  gap: 7 * s,
                }}
              >
                <Text style={{ fontFamily: bold, color: ink, fontSize: 15 }}>
                  {tr('Next up · {title}', { title: tr(next.title) })}
                </Text>
                <Text style={{ fontFamily: regular, color: '#3f596b', fontSize: 14 }}>
                  {tr(next.goal)}
                </Text>
                <View style={{ height: 6 * s }}>
                  <ProgressTrack fraction={badgeProgress(next, metrics) / next.target} />
                </View>
                <Text style={{ fontFamily: bold, color: blue, fontSize: 14 }}>
                  {badgeProgress(next, metrics)} / {next.target}
                </Text>
              </Pressable>
            )}
            <View style={{ flexDirection: 'row', gap: 9 * s, alignItems: 'stretch' }}>
              {filtered.slice(row * columns, (row + 1) * columns).map((b) => {
                const earned = badgeProgress(b, metrics) >= b.target;
                return (
                  <Pressable
                    key={b.title}
                    testID={'badge-' + badges.indexOf(b)}
                    accessibilityRole="button"
                    accessibilityLabel={tr(b.title)}
                    accessibilityHint={tr(b.goal)}
                    accessibilityValue={{
                      text: available ? tr(earned ? 'EARNED' : 'LOCKED') : tr('Unavailable'),
                    }}
                    onPress={() => open(b)}
                    style={{
                      flex: 1,
                      minHeight: 106 * s,
                      backgroundColor: '#fff',
                      borderWidth: 0.9 * s,
                      borderColor: '#c9d5de',
                      borderRadius: 14 * s,
                      padding: 11 * s,
                      justifyContent: 'space-between',
                      gap: 10 * s,
                    }}
                  >
                    <View style={styles.badgeTitle}>
                      <View style={{ width: 42, height: 42 }}>
                        <BadgeMedal badge={b} />
                      </View>
                      <Text style={styles.badgeName}>{tr(b.title)}</Text>
                    </View>
                    <Text style={styles.goal}>{tr(b.goal)}</Text>
                    <View
                      style={{
                        backgroundColor: earned ? '#def5eb' : '#eef2f4',
                        alignSelf: 'flex-start',
                        borderRadius: 12 * s,
                        paddingHorizontal: 12 * s,
                        paddingVertical: 2 * s,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: bold,
                          fontSize: 14,
                          color: earned ? '#096451' : muted,
                        }}
                      >
                        {available
                          ? earned
                            ? tr('EARNED')
                            : tr('LOCKED')
                          : loading
                            ? '…'
                            : tr('Unavailable')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
              {columns === 2 && filtered.length === row * 2 + 1 && <View style={{ flex: 1 }} />}
            </View>
          </View>
        ))}
      </View>
    </FlowSection>
  );
}
export function BadgeDetailBody({ badge }: { badge: Badge }) {
  const { c, data } = useLiveData();
  const s = Math.min(useWindowDimensions().width, 600) / 393;
  const has = !c.user || data.badgeMetrics !== null;
  const current = badgeProgress(badge, data.badgeMetrics ?? {});
  const related = badges
    .filter((b) => b.title !== badge.title && b.category === badge.category)
    .slice(0, 3);
  return (
    <FlowSection top={352}>
      <Text style={{ fontFamily: regular, color: '#3f596b', fontSize: 15 }}>{tr(badge.goal)}.</Text>
      <Text style={{ fontFamily: bold, color: ink, fontSize: 17 * s, marginTop: 14 * s }}>
        {tr('How to earn')}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => c.go(badge.route)}
        style={{
          borderColor: '#c9d5de',
          borderWidth: 1,
          borderRadius: 14 * s,
          padding: 14 * s,
          gap: 8 * s,
        }}
      >
        <Text style={{ fontFamily: bold, fontSize: 16, color: ink }}>{tr(badge.goal)}</Text>
        <View style={{ height: 7 * s }}>
          <ProgressTrack fraction={current / badge.target} />
        </View>
        <Text style={{ fontFamily: bold, fontSize: 15, color: blue }}>
          {has ? current + ' / ' + badge.target : tr('Progress unavailable')} ›
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => c.go('218:2549')}
        style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 * s }}
      >
        <Text style={{ fontFamily: bold, color: ink, fontSize: 17 * s }}>
          {tr('Related badges')}
        </Text>
        <Text style={{ fontFamily: bold, color: blue, fontSize: 15 }}>{tr('View all')}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 8 * s }}>
        {related.map((b) => (
          <Pressable
            key={b.title}
            accessibilityRole="button"
            onPress={() => c.setValue('badgeTitle', b.title)}
            style={{
              flex: 1,
              borderRadius: 12 * s,
              padding: 10 * s,
              gap: 6 * s,
              backgroundColor: '#edfbff',
            }}
          >
            <View style={{ width: 28 * s, height: 28 * s }}>
              <BadgeMedal badge={b} />
            </View>
            <Text style={{ fontFamily: bold, fontSize: 15, color: ink }}>{tr(b.title)}</Text>
          </Pressable>
        ))}
      </View>
    </FlowSection>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: 18, overflow: 'hidden', backgroundColor: '#c9ecf1', padding: 18, gap: 4 },
  background: { position: 'absolute', left: -3, right: -3, top: -10, bottom: -10 },
  sun: { position: 'absolute', right: 0, top: 0, width: 70, height: 70 },
  eyebrow: { fontFamily: bold, color: '#154657', fontSize: 14, paddingRight: 44 },
  total: { fontFamily: bold, color: '#093342', fontSize: 26, paddingRight: 32 },
  hint: { fontFamily: 'AfacadFlux_500Medium', color: '#123d4c', fontSize: 16, lineHeight: 20 },
  track: { height: 7, marginTop: 7 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 5 },
  filter: {
    minHeight: 44,
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: '#eaf6f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    flexGrow: 1,
  },
  half: { flexBasis: '45%' },
  active: { backgroundColor: '#006f86' },
  pressed: { opacity: 0.72 },
  filterLabel: {
    color: '#24485a',
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 15,
    textAlign: 'center',
  },
  selected: { color: '#fff' },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },
  title: { color: ink, fontFamily: bold, fontSize: 20 },
  count: { color: muted, fontFamily: 'AfacadFlux_500Medium', fontSize: 16 },
  badgeTitle: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  badgeName: { flex: 1, fontFamily: bold, fontSize: 16, color: ink, lineHeight: 19 },
  goal: { flexGrow: 1, fontFamily: regular, fontSize: 15, color: muted, lineHeight: 19 },
});
