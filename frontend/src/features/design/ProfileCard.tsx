import { MemberName } from './MemberName';
import { LevelSurface } from './CitizenKit';
import { k, Mark } from './CommunityKit';
import { useLeaderboard } from './useLeaderboard';
import { colors } from '../../theme/tokens';
import { memo, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { tr, uiLocale } from '../../i18n/messages';
import { useLiveData } from './live';
import { initials } from './communityView';
import { LevelSummary, useMemberLevel } from './LevelSummary';

export function ProfileExport() {
  const { c } = useLiveData();
  return (
    <Pressable
      testID="721:900"
      accessibilityRole="button"
      accessibilityLabel={tr('Export and share')}
      onPress={() => c.go('311:1506')}
      style={({ pressed }) => [s.icon, s.outline, pressed && s.pressed]}
    >
      <Image
        accessible={false}
        contentFit="contain"
        tintColor="#164b60"
        source={require('../../../assets/figma/mobile/91f35.svg')}
        style={s.export}
      />
    </Pressable>
  );
}

// Only a changed ranking needs to redraw the card on return to this tab.
export function ProfileCard() {
  const ranked = !!useLiveData().data.profile.public_ranking;
  const { own, current } = useLeaderboard('all', ranked);
  const rank = !ranked
    ? tr('Private')
    : own
      ? tr('Rank {rank}', { rank: own.place })
      : current
        ? '—'
        : '…';
  return <ProfileContent rank={rank} />;
}

// High Fidelity 2.0 · 7850:843
const ProfileContent = memo(function ProfileContent({ rank }: { rank: string }) {
  const { c, data } = useLiveData();
  const { labels, actions } = c.binding;
  const member = useMemberLevel();
  const { width, fontScale } = useWindowDimensions();
  const stack = width / fontScale < 300;
  const narrow = width < 360;
  const [failedAvatar, setFailedAvatar] = useState('');
  const edit = actions['666:3963'];
  const name = labels['666:3898'];
  return (
    <View testID="profile-card" style={s.card}>
      <LevelSurface profile>
        <View style={s.identity}>
          <View style={[k.row, k.grow, stack && s.stacked]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Profile picture')}
              style={[s.avatar, narrow && s.smallAvatar]}
              onPress={edit}
            >
              {data.avatarUrl && data.avatarUrl !== failedAvatar ? (
                <Image
                  testID="profile-avatar"
                  onError={() => setFailedAvatar(data.avatarUrl)}
                  source={{ uri: data.avatarUrl }}
                  cachePolicy="memory"
                  contentFit="cover"
                  accessible={false}
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <Text style={s.initials}>{initials(name)}</Text>
              )}
            </Pressable>
            <View style={stack ? s.full : k.grow}>
              <MemberName
                profile={data.profile}
                testID="profile-name"
                accessibilityRole="header"
                style={[s.name, narrow && s.smallName]}
              >
                {name}
              </MemberName>
              {data.profile.verified_volunteer && (
                <Text style={s.meta}>{tr('Approved BlueCitizen volunteer')}</Text>
              )}
              {!!data.profile.handle && <Text style={s.meta}>@{data.profile.handle}</Text>}
              {!!data.profile.location && <Text style={s.meta}>{data.profile.location}</Text>}
            </View>
          </View>
          <Pressable
            testID="759:518"
            accessibilityRole="button"
            accessibilityLabel={tr('Edit profile')}
            onPress={edit}
            style={({ pressed }) => [s.icon, s.edit, pressed && s.pressed]}
          >
            <Mark name="edit" color={colors.primary} size={22} />
          </Pressable>
        </View>
        {!!data.profile.bio && (
          <Text testID="profile-bio" style={s.bio}>
            {data.profile.bio}
          </Text>
        )}
        <Pressable
          testID="profile-level"
          accessibilityRole="button"
          accessibilityLabel={tr('View levels and rewards')}
          accessibilityValue={{ text: [member.title, member.progress].filter(Boolean).join(', ') }}
          onPress={() => c.go('240:442')}
          style={({ pressed }) => [s.level, pressed && s.pressed]}
        >
          <LevelSummary compact member={member} />
        </Pressable>
        <View testID="profile-stats" style={[s.stats, stack && s.stacked]}>
          {(
            [
              [
                '759:523',
                'Eco points',
                member.ready && (!c.user || data.hasPoints) ? data.points.toLocaleString(uiLocale()) : '…',
                '263:2756',
              ],
              ['759:548', 'Streak', member.ready ? labels['666:3969'] : '…', '670:5000'],
              ['759:521', 'Ranking', rank, '238:299'],
            ] as const
          ).map(([id, label, value, route]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              accessibilityLabel={
                id === '759:521' ? tr('View public rankings') : tr(label) + ', ' + value
              }
              accessibilityValue={{ text: value }}
              onPress={() => {
                if (id === '759:521') c.setValue('rankingPeriod', 'all');
                c.go(route);
              }}
              style={({ pressed }) => [
                k.action,
                s.stat,
                stack ? s.wideStat : k.grow,
                pressed && k.press,
              ]}
            >
              <View style={[k.row, s.statContent]}>
                {id === '759:521' && (
                  <Image
                    source={require('../../../assets/figma/mobile/profile-rank.svg')}
                    accessible={false}
                    style={{ width: 16, height: 16 }}
                    tintColor={colors.primary}
                  />
                )}
                <Text style={s.statValue}>{value}</Text>
              </View>
              <Text style={s.statLabel}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
      </LevelSurface>
    </View>
  );
});
const s = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  outline: { backgroundColor: 'white', borderWidth: 1, borderColor: '#BDD0DA' },
  card: { width: '100%' },
  identity: { ...k.row, alignItems: 'flex-start', padding: 6, paddingBottom: 0 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  full: { width: '100%' },
  edit: { backgroundColor: 'white' },
  bio: { ...k.text, lineHeight: 21, paddingHorizontal: 6, marginTop: 10, color: '#0E3545' },
  level: { marginTop: 12, marginHorizontal: 6, borderTopWidth: 1, borderColor: '#FFFFFFA8' },
  stats: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 13,
    backgroundColor: '#F5FCFE',
    padding: 4,
  },
  stat: { paddingHorizontal: 1, paddingVertical: 6, gap: 1, borderRadius: 10 },
  wideStat: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    width: '100%',
    gap: 6,
    paddingHorizontal: 8,
  },
  statContent: { gap: 3, maxWidth: '100%', flexShrink: 1 },
  statValue: {
    ...k.strong,
    fontSize: 18,
    lineHeight: 23,
    color: colors.primary,
    textAlign: 'center',
    flexShrink: 1,
  },
  statLabel: { ...k.meta, color: '#274A59', textAlign: 'center', flexShrink: 1 },
  export: { width: 22, height: 22 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: '#F3FCFE',
    borderColor: 'white',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallAvatar: { width: 52, height: 52, borderRadius: 26 },
  smallName: { fontSize: 21, lineHeight: 25 },
  initials: { ...k.strong, fontSize: 23, lineHeight: 28, color: colors.primary },
  name: { ...k.strong, color: '#082D3C', fontSize: 23, lineHeight: 27 },
  meta: {
    ...k.meta,
    color: '#113847',
    fontFamily: 'AfacadFlux_500Medium',
    fontSize: 16,
    lineHeight: 20,
  },
  pressed: { opacity: 0.75 },
});
