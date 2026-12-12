import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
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

// Sửa Design 7826:252 — keep the member, level and activity in one card.
export function ProfileCard() {
  const { c, data } = useLiveData();
  const { labels, actions } = c.binding;
  const member = useMemberLevel();
  const [failedAvatar, setFailedAvatar] = useState('');
  const edit = actions['666:3963'];
  const name = labels['666:3898'];
  return (
    <View testID="profile-card" style={s.card}>
      {/* The original profile level artwork, inset to leave the edit control unobstructed. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          testID="profile-level-sky"
          source={require('../../../assets/figma/mobile/1f702.svg')}
          accessible={false}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
        />
        <Image
          source={require('../../../assets/figma/mobile/2d12f.svg')}
          accessible={false}
          contentFit="contain"
          style={s.halo}
        />
        <Image
          testID="profile-level-sun"
          source={require('../../../assets/figma/mobile/73988.svg')}
          accessible={false}
          contentFit="contain"
          style={s.sun}
        />
      </View>
      <View style={s.body}>
        <View style={s.header}>
          <View style={s.identity}>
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
            <View style={s.copy}>
              <Text testID="profile-name" accessibilityRole="header" style={s.name}>
                {name}
              </Text>
              {!!data.profile.handle && <Text style={s.meta}>@{data.profile.handle}</Text>}
              {!!data.profile.location && <Text style={s.meta}>{data.profile.location}</Text>}
            </View>
          </View>
          <View style={s.actions}>
            <Pressable
              testID="759:518"
              accessibilityRole="button"
              accessibilityLabel={tr('Edit profile')}
              onPress={edit}
              style={({ pressed }) => [s.icon, s.edit, pressed && s.pressed]}
            >
              <Image
                accessible={false}
                source={require('../../../assets/figma/mobile/profile-edit.svg')}
                tintColor="#fff"
                contentFit="contain"
                style={s.gear}
              />
            </Pressable>
            <Pressable
              testID="759:521"
              accessibilityRole="button"
              accessibilityLabel={tr('View public rankings')}
              onPress={() => c.go('238:299')}
              style={({ pressed }) => [s.icon, s.outline, pressed && s.pressed]}
            >
              <Image
                accessible={false}
                source={require('../../../assets/figma/mobile/profile-rank.svg')}
                tintColor="#20485d"
                contentFit="contain"
                style={s.rank}
              />
            </Pressable>
          </View>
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
      </View>
      <View testID="profile-stats" style={s.stats}>
        {(
          [
            ['759:523', 'Eco points', labels['666:3967'], '263:2756'],
            ['759:548', 'Streak', labels['666:3969'], '670:5000'],
            ['profile-cleanups', 'Cleanups', labels['666:3971'], '311:1412'],
          ] as const
        ).map(([node, label, value, route], index) => (
          <Pressable
            key={node}
            testID={node}
            accessibilityRole="button"
            accessibilityLabel={tr(label) + ', ' + value}
            onPress={() => {
              if (node === 'profile-cleanups') {
                c.setValue('historyKind', 'Event check-ins');
                c.setValue('historyPeriod', 'All time');
              }
              c.go(route);
            }}
            style={({ pressed }) => [s.stat, index > 0 && s.separator, pressed && s.pressed]}
          >
            <Text style={s.statValue}>{value}</Text>
            <Text style={s.statLabel}>{tr(label)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  card: { borderRadius: 23, overflow: 'hidden', backgroundColor: '#fff', gap: 2, padding: 10 },
  halo: { position: 'absolute', top: -26, right: 38, width: 100, height: 100 },
  sun: { position: 'absolute', top: 2, right: 66, width: 44, height: 44 },
  body: { paddingHorizontal: 6, paddingTop: 5, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, flexWrap: 'wrap' },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#fff',
    backgroundColor: '#e5f8fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: bold, fontSize: 24, color: '#07566b' },
  copy: { flexGrow: 1, flexShrink: 1, maxWidth: '100%', gap: 2 },
  name: { paddingRight: 40, fontFamily: bold, fontSize: 23, lineHeight: 26, color: '#072c3c' },
  meta: { color: '#153f4f', fontSize: 16, lineHeight: 20, fontFamily: 'AfacadFlux_500Medium' },
  bio: { color: '#0f3547', fontFamily: 'AfacadFlux_400Regular', fontSize: 17, lineHeight: 22 },
  actions: { gap: 7, alignSelf: 'flex-start' },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  edit: { backgroundColor: '#006f86' },
  outline: { backgroundColor: '#fff', borderColor: '#b1cdd7', borderWidth: 1 },
  gear: { width: 23, height: 23 },
  rank: { width: 27, height: 27 },
  export: { width: 21, height: 23 },
  pressed: { opacity: 0.68 },
  level: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.65)', paddingVertical: 12 },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 15,
    backgroundColor: '#f4fcfd',
  },
  stat: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 3,
    gap: 1,
  },
  separator: { borderLeftWidth: 1, borderLeftColor: '#c5e1e8' },
  statValue: { color: '#07697d', fontFamily: bold, fontSize: 19, textAlign: 'center' },
  statLabel: {
    color: '#345365',
    fontFamily: 'AfacadFlux_500Medium',
    fontSize: 15,
    textAlign: 'center',
  },
});
