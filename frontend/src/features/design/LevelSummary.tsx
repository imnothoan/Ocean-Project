import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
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
  return { level, title, progress, ready };
}

export function LevelSummary({
  member,
  compact = false,
}: {
  member: ReturnType<typeof useMemberLevel>;
  compact?: boolean;
}) {
  const { level, title, progress, ready } = member;
  return (
    <View style={[s.summary, compact ? s.compact : s.expanded]}>
      <View style={[s.medal, compact && s.small]}>
        <Image
          accessible={false}
          source={require('../../../assets/figma/mobile/ff801.svg')}
          style={StyleSheet.absoluteFill}
        />
        <Image
          accessible={false}
          source={require('../../../assets/figma/mobile/d40bb.svg')}
          contentFit="contain"
          style={compact ? s.smallLeaf : s.leaf}
        />
      </View>
      <View style={s.copy}>
        {!compact && <Text style={s.eyebrow}>{tr('YOUR CURRENT LEVEL')}</Text>}
        <Text style={compact ? s.compactTitle : s.level} accessibilityLiveRegion="polite">
          {title}
          {compact && ready ? ' · ' + tr(level.name) : ''}
        </Text>
        {ready && (
          <>
            {!compact && <Text style={s.name}>{tr(level.name)}</Text>}
            <Text style={s.xp}>{progress}</Text>
            <View style={s.progress}>
              <ProgressTrack fraction={level.fraction} track="#e3f6f8" fill="#0c6177" />
            </View>
          </>
        )}
      </View>
      {compact && (
        <Image
          accessible={false}
          source={require('../../../assets/figma/mobile/6e0d0.svg')}
          style={s.chevron}
          contentFit="contain"
          tintColor="#154657"
        />
      )}
    </View>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  expanded: { flex: 1 },
  compact: { gap: 11 },
  medal: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  small: { width: 42, height: 42, backgroundColor: '#169bb4', borderRadius: 21 },
  leaf: { width: 29, height: 31 },
  smallLeaf: { width: 23, height: 25 },
  copy: { flex: 1, gap: 2, minWidth: 0 },
  eyebrow: { fontFamily: bold, fontSize: 14, color: '#154657' },
  level: { fontFamily: bold, fontSize: 23, color: '#093342' },
  compactTitle: { fontFamily: bold, fontSize: 19, color: '#093342' },
  name: { fontFamily: bold, fontSize: 16, color: '#163d4c' },
  xp: { fontFamily: 'AfacadFlux_500Medium', fontSize: 16, color: '#123d4c' },
  progress: { height: 7, marginVertical: 3 },
  chevron: { width: 9, height: 16 },
});
