import { LevelSurface, v } from './CitizenKit';
import { k } from './CommunityKit';
import { useLeaderboard } from './useLeaderboard';
import { colors } from '../../theme/tokens';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

// High Fidelity 2.0 · 7850:843
export function ProfileCard() {
  const { c, data } = useLiveData();
  const { labels, actions } = c.binding;
  const member = useMemberLevel();
  const ranked = !!data.profile.public_ranking;
  const { own, current } = useLeaderboard('all', ranked);
  const rank = !ranked
    ? tr('Private')
    : own
      ? tr('Rank {rank}', { rank: own.place })
      : current
        ? '—'
        : '…';
  const [failedAvatar, setFailedAvatar] = useState('');
  const edit = actions['666:3963'];
  const name = labels['666:3898'];
  return (
    <View testID="profile-card" style={{ gap: 9 }}>
      <LevelSurface profile>
        <View style={[k.row, { flexWrap: 'wrap' }]}>
          <View style={[k.row, { flexGrow: 1, flexBasis: 175 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Profile picture')}
              style={s.avatar}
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
            <View style={k.grow}>
              <Text testID="profile-name" accessibilityRole="header" style={s.name}>
                {name}
              </Text>
              {!!data.profile.handle && <Text style={s.meta}>@{data.profile.handle}</Text>}
              {!!data.profile.location && <Text style={s.meta}>{data.profile.location}</Text>}
            </View>
          </View>
          <View style={{ alignSelf: 'flex-end' }}>
            <Pressable
              testID="759:518"
              accessibilityRole="button"
              accessibilityLabel={tr('Edit profile')}
              onPress={edit}
              style={({ pressed }) => [
                k.action,
                k.row,
                { borderRadius: 24, paddingHorizontal: 12, backgroundColor: 'white', gap: 4 },
                pressed && k.press,
              ]}
            >
              <Image
                source={require('../../../assets/figma/mobile/profile-edit.svg')}
                accessible={false}
                tintColor={colors.primary}
                style={{ width: 17, height: 17 }}
              />
              <Text style={k.link}>{tr('Edit profile')}</Text>
            </Pressable>
          </View>
        </View>
        <Pressable
          testID="profile-level"
          accessibilityRole="button"
          accessibilityLabel={tr('View levels and rewards')}
          accessibilityValue={{ text: [member.title, member.progress].filter(Boolean).join(', ') }}
          onPress={() => c.go('240:442')}
          style={({ pressed }) => pressed && s.pressed}
        >
          <LevelSummary compact member={member} />
        </Pressable>
      </LevelSurface>
      <View
        testID="profile-stats"
        style={[k.row, k.line, { alignItems: 'stretch', paddingBottom: 8, gap: 4 }]}
      >
        {(
          [
            [
              '759:523',
              'Eco points',
              member.ready ? data.points.toLocaleString(uiLocale()) : '…',
              '263:2756',
            ],
            ['759:548', 'Streak', member.ready ? labels['666:3969'] : '…', '670:5000'],
            ['759:521', 'Community', rank, '238:299'],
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
              k.grow,
              k.action,
              { paddingVertical: 7, gap: 4 },
              pressed && k.press,
            ]}
          >
            <View style={[k.row, { gap: 3 }]}>
              {id === '759:521' && (
                <Image
                  source={require('../../../assets/figma/mobile/profile-rank.svg')}
                  accessible={false}
                  style={{ width: 18, height: 18 }}
                  tintColor={colors.primary}
                />
              )}
              <Text style={[v.sub, { color: colors.primary, textAlign: 'center', flexShrink: 1 }]}>
                {value}
              </Text>
            </View>
            <Text style={[k.meta, { textAlign: 'center' }]}>{tr(label)}</Text>
          </Pressable>
        ))}
      </View>
      {!!data.profile.bio && (
        <Text testID="profile-bio" style={k.text}>
          {data.profile.bio}
        </Text>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  outline: { backgroundColor: '#E5F7FA' },
  export: { width: 22, height: 22 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { ...v.title, color: colors.primary },
  name: { ...v.title },
  meta: { ...k.meta, color: '#123948' },
  pressed: { opacity: 0.75 },
});
