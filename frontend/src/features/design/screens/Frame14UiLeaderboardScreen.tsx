import { MemberName } from '../MemberName';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { api } from '../../../lib/api';
import { Frame } from '../components';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { result } from '../workflow';
import { initials } from '../communityView';

import { useLeaderboard, type Standing } from '../useLeaderboard';
import { LevelSurface } from '../CitizenKit';
import { k, Primary } from '../CommunityKit';
import { colors } from '../../../theme/tokens';

const periods = [
  ['238:314', 'all', 'All time'],
  ['238:312', 'month', 'This month'],
  ['238:310', 'week', 'This week'],
] as const;
function Podium({ leaders, open }: { leaders: Standing[]; open: (row: Standing) => void }) {
  return (
    <LevelSurface>
      <Text accessibilityRole="header" style={s.podiumHeading}>
        {tr('Top eco contributors')}
      </Text>
      <View style={s.leaders} testID="rank-podium">
        {leaders.map((row) => {
          const first = row.place === 1,
            second = row.place === 2;
          return (
            <Pressable
              key={row.member_id}
              testID={'podium-member-' + row.member_id}
              accessibilityRole="button"
              accessibilityLabel={
                row.display_name +
                ', ' +
                tr('Rank {rank} · {points} XP', {
                  rank: row.place,
                  points: row.points.toLocaleString(uiLocale()),
                })
              }
              onPress={() => open(row)}
              style={({ pressed }) => [
                s.leader,
                first ? s.first : second ? s.second : s.third,
                pressed && k.press,
              ]}
            >
              <View
                style={[
                  k.center,
                  s.avatar,
                  { backgroundColor: first ? '#FFECCB' : second ? '#FFE4DE' : '#D9F3ED' },
                ]}
              >
                <Text
                  style={[
                    k.strong,
                    { fontSize: 22, color: first ? '#874800' : second ? '#9E3344' : '#116656' },
                  ]}
                >
                  {initials(row.display_name)}
                </Text>
              </View>
              <View style={s.leaderName}>
                <MemberName profile={row} centered style={s.label}>{row.display_name}</MemberName>
              </View>
              <Text style={[s.score, { textAlign: 'center' }]}>
                {row.points.toLocaleString(uiLocale())} XP
              </Text>
              <View
                style={[
                  s.medal,
                  k.center,
                  { backgroundColor: first ? colors.warning : second ? colors.surface : colors.sky },
                ]}
              >
                <Text style={k.strong}>{row.place}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </LevelSurface>
  );
}
// Figma 238:299. Only members who choose to publish their score appear.
export function Frame14UiLeaderboardScreen() {
  const { c, data, loading } = useLiveData();
  const uid = c.user?.id;
  const joined = !!data.profile.public_ranking;
  const period = c.values.rankingPeriod || 'all';
  const [name, setName] = useState('');
  const { current, rows, own, retry } = useLeaderboard(period);
  const leaders = rows.slice(0, 3);
  if (leaders.length === 3 && leaders[0].points > leaders[1].points) {
    [leaders[0], leaders[1]] = [leaders[1], leaders[0]];
  }
  const open = (row: Standing) => {
    c.setValue('publicUserId', row.member_id);
    c.go('666:4125');
  };
  const toggle = () =>
    c.run(async () => {
      const display = name.trim();
      if (!data.profile.display_name && !display) throw new Error(tr('Enter a public display name.'));
      result(
        await api.put('/api/profiles/me/ranking', {
          public_ranking: !joined,
          ...(data.profile.display_name ? {} : { display_name: display }),
        }),
      );
      c.refresh('ranking');
      retry();
    }, true);
  return (
    <Frame
      toolbar={{ title: 'Leaderboard', backId: '238:302' }}
      id="238:299"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={133}>
        <View style={s.filters} accessibilityRole="radiogroup">
          {periods.map(([id, value, label]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="radio"
              aria-checked={value === period}
              accessibilityState={{ checked: value === period }}
              onPress={() => c.setValue('rankingPeriod', value)}
              style={[s.filter, value === period && s.active]}
            >
              <Text style={[s.label, value === period && s.onActive]}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
        {!leaders.length && (
          <Text accessibilityRole="header" style={s.heading}>
            {tr('Top eco contributors')}
          </Text>
        )}
        {!uid ? (
          <SmallButton label={tr('Sign in to see rankings')} onPress={toggle} />
        ) : (
          <>
            {!current ? (
              <Text accessibilityLiveRegion="polite" style={s.body}>
                {tr('Loading rankings…')}
              </Text>
            ) : current.failed ? (
              <SmallButton label={tr('Retry rankings')} onPress={retry} />
            ) : rows.length ? (
              <Podium leaders={leaders} open={open} />
            ) : (
              <Text style={s.body}>{tr('No members ranked for this period.')}</Text>
            )}
            <Text style={k.meta}>{tr('Only members who share their XP appear here.')}</Text>
            <View style={s.personal}>
              <Text style={s.heading}>{tr('Your rank')}</Text>
              <Text testID="personal-standing" style={s.body}>
                {own
                  ? tr('Rank {rank} · {points} XP', {
                      rank: own.place,
                      points: own.points.toLocaleString(uiLocale()),
                    })
                  : !joined
                    ? tr('Choose to show your name and earned XP here.')
                    : current && !current.failed
                      ? tr('Earn XP in this period to appear in the rankings.')
                      : '…'}
              </Text>
              {!joined && !data.profile.display_name && !loading && (
                <TextInput
                  accessibilityLabel={tr('Public display name')}
                  placeholder={tr('Public display name')}
                  placeholderTextColor="#526b75"
                  maxLength={80}
                  value={name}
                  onChangeText={setName}
                  style={s.input}
                />
              )}
              {(!loading || !!data.profile.display_name) && (
                <Primary
                  label={tr(joined ? 'Leave public rankings' : 'Join public rankings')}
                  disabled={loading || !current}
                  press={toggle}
                />
              )}
            </View>
            {rows.length > 3 && (
              <Text accessibilityRole="header" style={s.heading}>
                {tr('Community rankings')}
              </Text>
            )}
            {rows.slice(3, 100).map((row) => (
              <Pressable
                key={row.member_id}
                accessibilityRole="button"
                onPress={() => open(row)}
                style={s.row}
              >
                <Text style={s.place}>#{row.place}</Text>
                <View style={s.rowAvatar}>
                  <Image
                    accessible={false}
                    source={require('../../../../assets/figma/mobile/385e0.svg')}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={s.initials}>{initials(row.display_name)}</Text>
                </View>
                <View style={s.grow}>
                  <MemberName profile={row} style={[s.label, { textAlign: 'left' }]}>
                    {row.display_name}
                  </MemberName>
                </View>
                <Text style={s.score}>{row.points.toLocaleString(uiLocale())} XP</Text>
              </Pressable>
            ))}
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: {
    flexGrow: 1,
    flexBasis: 76,
    minHeight: 44,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#edf3f5',
    borderRadius: 20,
  },
  active: { backgroundColor: colors.aqua },
  onActive: { color: colors.navy },
  heading: { ...styles.heading, marginTop: 4 },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, textAlign: 'center', color: '#173e4d' },
  body: { ...styles.body, color: '#355665' },
  podiumHeading: { ...k.link, color: '#103E4F', textTransform: 'uppercase' },
  leaders: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'stretch',
    justifyContent: 'center',
    paddingTop: 54,
  },
  leader: {
    flex: 1,
    minWidth: 0,
    maxWidth: 173,
    gap: 6,
    alignItems: 'center',
    backgroundColor: '#F6FBFC',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingTop: 31,
    paddingHorizontal: 4,
    paddingBottom: 10,
  },
  leaderName: { alignSelf: 'stretch', justifyContent: 'center' },
  first: { minHeight: 146 },
  second: { minHeight: 114, marginTop: 32 },
  third: { minHeight: 102, marginTop: 44 },
  avatar: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    top: -30,
    alignSelf: 'center',
  },
  medal: { width: 36, height: 25, borderRadius: 15 },
  initials: { color: '#142e38', fontFamily: 'AfacadFlux_700Bold', fontSize: 15 },
  rowAvatar: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  place: { fontSize: 20, fontFamily: 'AfacadFlux_700Bold', color: '#1c5263' },
  score: { color: '#176375', fontFamily: 'AfacadFlux_700Bold', fontSize: 15 },
  personal: {
    paddingVertical: 10,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: '#d2dee2',
  },
  grow: { flex: 1, minWidth: 0 },
  input: {
    minHeight: 44,
    backgroundColor: '#fff',
    borderColor: '#94b6c0',
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
    paddingHorizontal: 10,
    color: '#183644',
  },
});
