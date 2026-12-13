import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { v } from './CitizenKit';
import { k, Mark } from './CommunityKit';
import { colors } from '../../theme/tokens';
import { tr, uiLocale } from '../../i18n/messages';
import { ProgressTrack } from './BadgeCollection';
import { levelFor, lifetimeXp } from './activity';
import { useLiveData } from './live';

// The two cards share one XP scale. Redeemable points can go down after claiming a reward.
export function useMemberLevel() {
  const { c, data, loading } = useLiveData();
  const xp = lifetimeXp(data.earnings);
  const level = levelFor(xp);
  const ready = !c.user || data.earnings !== null;
  const title = ready
    ? tr('Level {number}', { number: level.number })
    : tr(loading ? 'Loading level…' : 'Level unavailable');
  const progress = !ready
    ? ''
    : level.target
      ? tr('{earned} / {needed} XP this level', {
          earned: (xp - level.start).toLocaleString(uiLocale()),
          needed: (level.target - level.start).toLocaleString(uiLocale()),
        })
      : tr('{points} XP earned', { points: xp.toLocaleString(uiLocale()) });
  return { level, title, progress, ready, xp };
}

export function LevelSummary({
  member,
  compact = false,
}: {
  member: ReturnType<typeof useMemberLevel>;
  compact?: boolean;
}) {
  const { level, title, progress, ready } = member;
  if (compact) {
    return (
      <View style={[k.row, s.summary]}>
        <View style={[k.center, s.leaf]}>
          <Mark name="leaf" size={23} color="#0B5264" />
        </View>
        <View style={[k.grow, s.copy]}>
          <Text accessibilityLiveRegion="polite" style={s.title}>
            {title}
            {ready && (
              <>
                {' '}
                · <Text>{tr(level.name)}</Text>
              </>
            )}
          </Text>
          {ready && (
            <>
              <Text style={s.xp}>{progress}</Text>
              <View style={s.track}>
                <ProgressTrack fraction={level.fraction} track="#E5F7FA" fill="#0C6177" />
              </View>
            </>
          )}
        </View>
        <Mark name="arrow" color="#124359" size={18} />
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={k.row}>
        <View
          style={[
            k.center,
            { width: 54, height: 54, backgroundColor: '#C2F1F3', borderRadius: 28 },
          ]}
        >
          <Image
            accessible={false}
            source={require('../../../assets/figma/mobile/d40bb.svg')}
            contentFit="contain"
            tintColor={colors.primary}
            style={{ width: 27, height: 27 }}
          />
        </View>
        <View style={[k.grow, { gap: 4 }]}>
          <Text style={[k.link, { color: '#124359', textTransform: 'uppercase' }]}>{title}</Text>
          {ready && (
            <Text style={v.sub} accessibilityLiveRegion="polite">
              {tr(level.name)}
            </Text>
          )}
        </View>
      </View>
      {ready && (
        <>
          <View style={[k.row, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }]}>
            <Text style={[k.link, { color: '#123948' }]}>{progress}</Text>
            {!!level.target && (
              <Text style={[k.meta, { color: '#123948' }]}>
                {tr('{count} XP left', { count: level.remaining.toLocaleString(uiLocale()) })}
              </Text>
            )}
          </View>
          <View style={{ height: 10 }}>
            <ProgressTrack fraction={level.fraction} track="#E5F7FA" fill={colors.warning} />
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  summary: { paddingVertical: 13, minHeight: 60 },
  leaf: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF7D' },
  copy: { gap: 2 },
  title: { ...k.strong, fontSize: 19, lineHeight: 23, color: '#093342' },
  xp: {
    ...k.meta,
    fontFamily: 'AfacadFlux_500Medium',
    fontSize: 16,
    lineHeight: 20,
    color: '#123948',
  },
  track: { marginTop: 4, height: 7 },
});
