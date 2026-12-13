import { k, Mark, Primary } from './CommunityKit';
import { LevelSurface, Segments, v } from './CitizenKit';
import { memberActivity } from './activity';
import { colors } from '../../theme/tokens';
import { tr, uiLocale } from '../../i18n/messages';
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
  const one = width / fontScale < 292;
  const known = !c.user || data.badgeMetrics !== null;
  const metrics = data.badgeMetrics ?? {};
  const filter = c.values.badgeCategory || 'All';
  const state = Number(c.values.badgeState || 0);
  const earned = (b: Badge) => badgeProgress(b, metrics) === b.target;
  const count = badges.filter(earned).length;
  const items = badges.filter(
    (b) =>
      (filter === 'All' || filter === b.category) && (!state || (known && earned(b) === (state === 1))),
  );
  const next = badges
    .filter((b) => !earned(b))
    .sort((a, b) => badgeProgress(b, metrics) / b.target - badgeProgress(a, metrics) / a.target)[0];
  const open = (b: Badge) => {
    c.setValue('badgeTitle', b.title);
    c.go('670:4529');
  };
  return (
    <FlowSection top={132}>
      <LevelSurface>
        <Text style={[k.link, { color: '#104056' }]}>{tr('YOUR ECO JOURNEY')}</Text>
        <Text style={v.title} accessibilityLiveRegion="polite">
          {known
            ? tr('{earned} of {length} badges', { earned: count, length: badges.length })
            : tr(loading ? 'Loading…' : 'Records unavailable')}
        </Text>
        {known && next && (
          <Pressable accessibilityRole="button" hitSlop={6} onPress={() => open(next)}>
            <Text style={k.text}>{tr('Next up · {goal}', { goal: tr(next.goal) })} ›</Text>
          </Pressable>
        )}
        {known && (
          <View style={{ height: 8 }}>
            <ProgressTrack fraction={count / badges.length} track="#EDFBFF" fill={colors.primary} />
          </View>
        )}
      </LevelSurface>
      <Segments
        active={state}
        choices={[
          { label: tr('All badges') },
          { label: tr('Earned'), weight: 1.18 },
          { label: tr('In progress'), weight: 1.6 },
        ]}
        select={(i) => c.setValue('badgeState', String(i))}
      />
      <View style={[k.row, { justifyContent: 'space-between', marginTop: 5 }]}>
        <Text accessibilityRole="header" style={v.sub}>
          {tr('Collection')}
        </Text>
        <Text style={k.link}>{known ? tr('{earned} earned', { earned: count }) : '…'}</Text>
      </View>
      <View accessibilityRole="radiogroup" style={[k.row, { flexWrap: 'wrap', gap: 6 }]}>
        {['All', 'Community', 'Cleanup', 'Knowledge'].map((cat, i) => (
          <Pressable
            key={cat}
            testID={'218:' + (2567 + i * 2)}
            accessibilityRole="radio"
            accessibilityState={{ checked: filter === cat }}
            aria-checked={filter === cat}
            onPress={() => c.setValue('badgeCategory', cat)}
            style={[
              k.action,
              {
                flexGrow: 1,
                borderBottomWidth: 2,
                borderColor: cat === filter ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text style={[k.link, { color: cat === filter ? colors.primary : colors.ink }]}>
              {tr(cat)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {items.map((b) => {
          const done = known && earned(b);
          const amount = badgeProgress(b, metrics);
          return (
            <Pressable
              key={b.art}
              testID={'badge-' + b.art}
              accessibilityLabel={tr(b.title)}
              accessibilityRole="button"
              accessibilityValue={{
                text: known
                  ? done
                    ? tr('EARNED')
                    : amount + ' / ' + b.target
                  : tr('Progress unavailable'),
              }}
              onPress={() => open(b)}
              style={({ pressed }) => [
                s.tile,
                v.outline,
                { width: one ? '100%' : '48%' },
                pressed && k.press,
              ]}
            >
              <View style={{ width: 56, height: 56 }}>
                <BadgeMedal badge={b} />
                {done && (
                  <View style={s.tick}>
                    <Mark name="check" size={14} color="white" />
                  </View>
                )}
              </View>
              <Text style={[k.strong, { textAlign: 'center' }]}>{tr(b.title)}</Text>
              <Text style={[k.meta, { textAlign: 'center' }]}>{tr(b.goal)}</Text>
              {known && !done && b.target > 1 && (
                <View style={{ width: '100%', gap: 4, marginTop: 'auto' }}>
                  <Text style={[k.link, { textAlign: 'center' }]}>
                    {amount} / {b.target}
                  </Text>
                  <View style={{ height: 6 }}>
                    <ProgressTrack
                      fraction={amount / b.target}
                      fill={colors.aquaPressed}
                      track="#E3F6F9"
                    />
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {!items.length && (
        <Text style={k.text}>
          {tr(known ? 'No badges match these filters.' : loading ? 'Loading…' : 'Records unavailable')}
        </Text>
      )}
    </FlowSection>
  );
}
export function BadgeDetailBody({ badge }: { badge: Badge }) {
  const { c, data } = useLiveData();
  const known = !c.user || data.badgeMetrics !== null;
  const amount = badgeProgress(badge, data.badgeMetrics ?? {});
  const done = known && amount === badge.target;
  const related = badges
    .filter((b) => b.title !== badge.title && b.category === badge.category)
    .slice(0, 3);
  const activity = memberActivity(data, c.user?.id)
    .filter((a) =>
      badge.metric === 'events'
        ? a.kind === 'Event check-ins'
        : badge.metric === 'claims'
          ? a.kind === 'Rewards'
          : badge.metric === 'learning'
            ? a.kind === 'Learning'
            : badge.metric === 'resolved'
              ? a.kind === 'Verified reports'
              : badge.metric === 'actions' && a.points > 0,
    )
    .slice(0, Math.min(3, amount));
  return (
    <FlowSection top={132}>
      <LevelSurface>
        <View style={s.medal}>
          <BadgeMedal badge={badge} />
        </View>
        <Text accessibilityRole="header" style={[v.title, { textAlign: 'center' }]}>
          {tr(badge.title)}
        </Text>
        <View style={[v.tag, { alignSelf: 'center' }]}>
          <Text style={k.link}>
            {known ? (done ? tr('EARNED') : tr('IN PROGRESS')) : tr('Progress unavailable')}
          </Text>
        </View>
      </LevelSurface>
      <Text style={[v.sub, { marginTop: 14 }]}>{tr('How to earn')}</Text>
      <Text style={v.body}>{tr(badge.goal)}</Text>
      {known && (
        <View style={k.row}>
          <View style={{ height: 8, flex: 1 }}>
            <ProgressTrack fraction={amount / badge.target} fill={colors.primary} />
          </View>
          <Text style={k.link}>
            {amount} / {badge.target}
          </Text>
        </View>
      )}
      {activity.map((a, i) => (
        <View key={i} style={[k.row, k.line, { paddingVertical: 12 }]}>
          <Mark name="check" color={colors.primary} />
          <View style={k.grow}>
            <Text style={k.strong}>{a.title}</Text>
            <Text style={k.meta}>{new Date(a.date).toLocaleDateString(uiLocale())}</Text>
          </View>
          <Text style={k.link}>
            {a.points > 0 ? '+' + a.points + ' XP' : tr('{points} pts', { points: a.points })}
          </Text>
        </View>
      ))}
      <Primary
        label={tr(done ? 'See all badges' : 'Continue this activity')}
        press={() => c.go(done ? '218:2549' : badge.route)}
      />
      <Text style={[v.sub, { marginTop: 12 }]}>{tr('Related badges')}</Text>
      <View style={[k.row, { alignItems: 'flex-start' }]}>
        {related.map((b) => (
          <Pressable
            key={b.title}
            accessibilityRole="button"
            onPress={() => c.setValue('badgeTitle', b.title)}
            style={[k.grow, { gap: 7, alignItems: 'center', paddingVertical: 8 }]}
          >
            <View style={{ width: 55, height: 55 }}>
              <BadgeMedal badge={b} />
            </View>
            <Text style={[k.link, { textAlign: 'center' }]}>{tr(b.title)}</Text>
          </Pressable>
        ))}
      </View>
    </FlowSection>
  );
}
const s = StyleSheet.create({
  tile: { alignItems: 'center', padding: 10, gap: 5, minHeight: 134 },
  tick: {
    position: 'absolute',
    bottom: -1,
    right: -5,
    backgroundColor: '#036D62',
    borderColor: 'white',
    borderWidth: 2,
    borderRadius: 13,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medal: {
    width: 126,
    height: 126,
    borderRadius: 65,
    padding: 7,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF88',
  },
});
