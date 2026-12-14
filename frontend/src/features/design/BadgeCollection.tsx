import { k, Mark, Primary } from './CommunityKit';
import { Segments, v } from './CitizenKit';
import { memberActivity } from './activity';
import { colors } from '../../theme/tokens';
import { tr, uiLocale } from '../../i18n/messages';
import { memo } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { badgeArt } from './badgeArt';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { badges, badgeProgress, type Badge } from './badges';
import { FlowSection, useLiveData } from './live';

const palette = {
  Community: ['#E4F1FF', '#C4E1FA', '#86C4F5', '#20588A'],
  Cleanup: ['#DAF6F3', '#A6E7DE', '#56CEBC', '#095D5B'],
  Knowledge: ['#FFF3D8', '#FFE0A4', '#FFC75E', '#8B4A10'],
} as const;

export const BadgeMedal = memo(function BadgeMedal({ badge }: { badge: Badge }) {
  const [base, surf, highlight, ink] = palette[badge.category];
  const [wash, outline] = badgeArt[badge.art];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" accessible={false}>
      <Circle cx={50} cy={50} r={48} fill={base} />
      <Path d="M8 72 Q20 64 34 71 T60 71 T86 71 L92 72 A47.41 47.41 0 0 1 8 72Z" fill={surf} />
      <Circle cx={50} cy={50} r={48} stroke={ink} strokeWidth={1.8} fill="none" />
      <Circle cx={50} cy={50} r={43} stroke="white" strokeWidth={2} fill="none" />
      <G transform="translate(18 15) scale(0.25)">
        <Path d={wash} fill={highlight} />
        <Path d={outline} fill={ink} />
      </G>
    </Svg>
  );
});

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
  const one = width / fontScale < 286;
  const known = !c.user || data.badgeMetrics !== null;
  const metrics = data.badgeMetrics ?? {};
  const filter = c.values.badgeCategory || 'All';
  const state = Number(c.values.badgeState || 0);
  const earned = (b: Badge) => badgeProgress(b, metrics) === b.target;
  const count = badges.filter(earned).length;
  const items = badges.filter(
    (b) =>
      (filter === 'All' || filter === b.category) &&
      (!state || (known && earned(b) === (state === 1))),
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
      <View style={s.summary}>
        <Text style={v.sub} accessibilityLiveRegion="polite">
          {known
            ? tr('{earned} of {length} badges', { earned: count, length: badges.length })
            : tr(loading ? 'Loading…' : 'Records unavailable')}
        </Text>
        {known && (
          <View style={{ height: 8 }}>
            <ProgressTrack fraction={count / badges.length} track="#D2E6EE" fill={colors.primary} />
          </View>
        )}
        {known && next && (
          <Pressable
            accessibilityRole="button"
            testID="next-achievement"
            style={[k.row, { minHeight: 44, paddingVertical: 4 }]}
            onPress={() => open(next)}
          >
            <Text style={[k.text, k.grow, { color: '#164E60' }]}>
              {tr('Next up · {goal}', { goal: tr(next.goal) })}
            </Text>
            <Mark name="arrow" color={colors.primary} size={19} />
          </Pressable>
        )}
      </View>
      {(count > 0 || state !== 0) && (
        <Segments
          shortcuts
          active={state}
          choices={[
            { label: tr('All badges') },
            { label: tr('Earned'), weight: 1.18 },
            { label: tr('In progress'), weight: 1.6 },
          ]}
          select={(i) => c.setValue('badgeState', String(i))}
        />
      )}
      <View
        accessibilityRole="radiogroup"
        style={[
          k.row,
          {
            flexWrap: 'wrap',
            gap: 4,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.line,
          },
        ]}
      >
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          rowGap: 12,
        }}
      >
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
              style={({ pressed }) => [s.tile, { width: one ? '100%' : '48%' }, pressed && k.press]}
            >
              <View style={{ width: 86, height: 86 }}>
                <BadgeMedal badge={b} />
                {done && (
                  <View style={s.tick}>
                    <Mark name="check" size={14} color="white" />
                  </View>
                )}
              </View>
              <Text style={[k.strong, { textAlign: 'center', fontSize: 18, lineHeight: 21 }]}>
                {tr(b.title)}
              </Text>
              {done ? (
                <Text style={[k.link, { color: '#036D62' }]}>{tr('Earned')}</Text>
              ) : (
                <Text style={[k.meta, { textAlign: 'center', fontSize: 16, lineHeight: 19 }]}>
                  {tr(b.goal)}
                </Text>
              )}
              {known && !done && amount > 0 && (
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
          {tr(
            known ? 'No badges match these filters.' : loading ? 'Loading…' : 'Records unavailable',
          )}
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
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 6 }}>
        <View style={s.medal}>
          <BadgeMedal badge={badge} />
        </View>
        <Text accessibilityRole="header" style={[v.title, { textAlign: 'center' }]}>
          {tr(badge.title)}
        </Text>
        <Text style={[k.link, { color: palette[badge.category][3] }]}>
          {tr(badge.category)} ·{' '}
          {known ? (done ? tr('Earned') : tr('In progress')) : tr('Progress unavailable')}
        </Text>
      </View>
      <View style={{ gap: 4, marginTop: 6 }}>
        {!done && <Text style={v.sub}>{tr('How to earn')}</Text>}
        <Text style={v.body}>{tr(badge.goal)}</Text>
      </View>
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
        label={tr(done ? 'See all badges' : actionLabel[badge.route] || 'Continue this activity')}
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
const actionLabel: Record<string, string> = {
  '670:5000': 'Daily missions',
  '230:1379': 'View my reports',
  '258:426': 'Explore events',
  '244:550': 'Browse guides',
  '101:2769': 'Community',
  '230:1093': 'Report',
  '230:1356': 'Report a wildlife sighting',
  '230:1213': 'Report pollution',
  '115:422': 'Create a post',
  '240:442': 'View rewards',
};

const s = StyleSheet.create({
  summary: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 8,
    backgroundColor: '#EDFBFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#C4DFE7',
  },
  tile: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 3,
    gap: 5,
    borderRadius: 16,
  },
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
  medal: { width: 134, height: 134, alignSelf: 'center' },
});
