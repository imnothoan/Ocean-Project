import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { api } from '../../../lib/api';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { result } from '../workflow';
import { initials } from '../communityView';

type Standing = { member_id: string; display_name: string; points: number; place: number };
const periods = [
  ['238:310', 'week', 'This week'],
  ['238:312', 'month', 'This month'],
  ['238:314', 'all', 'All time'],
] as const;

const podiumArt = {
  background: require('../../../../assets/figma/mobile/e52d4.svg'),
  halo: require('../../../../assets/figma/mobile/2d12f.svg'),
  sun: require('../../../../assets/figma/mobile/09f7d.svg'),
  first: require('../../../../assets/figma/mobile/4e4cf.svg'),
  second: require('../../../../assets/figma/mobile/c2f1d.svg'),
  third: require('../../../../assets/figma/mobile/1c9c5.svg'),
  winnerAvatar: require('../../../../assets/figma/mobile/bee42.svg'),
  avatar: require('../../../../assets/figma/mobile/dd9c9.svg'),
  gold: require('../../../../assets/figma/mobile/715b7.svg'),
  silver: require('../../../../assets/figma/mobile/ba7d2.svg'),
};

function Podium({ leaders, open }: { leaders: Standing[]; open: (row: Standing) => void }) {
  return (
    <View style={s.podium} testID="rank-podium">
      <Image
        accessible={false}
        source={podiumArt.background}
        contentFit="fill"
        style={StyleSheet.absoluteFill}
      />
      <Image accessible={false} source={podiumArt.halo} style={s.halo} />
      <Image accessible={false} source={podiumArt.sun} style={s.sun} />
      <Text accessibilityRole="header" style={s.podiumHeading}>
        {tr('Top eco contributors')}
      </Text>
      <View style={s.leaders}>
        {leaders.map((row) => {
          const first = row.place === 1;
          const second = row.place === 2;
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
              style={[s.leader, first ? s.first : second ? s.second : s.third]}
            >
              <Image
                accessible={false}
                source={first ? podiumArt.first : second ? podiumArt.second : podiumArt.third}
                contentFit="fill"
                style={StyleSheet.absoluteFill}
              />
              <View style={[s.avatar, first && s.winnerAvatar]}>
                <Image
                  accessible={false}
                  source={first ? podiumArt.winnerAvatar : podiumArt.avatar}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={s.initials}>{initials(row.display_name)}</Text>
                <View style={[s.medal, first && s.gold]}>
                  <Image
                    accessible={false}
                    source={first ? podiumArt.gold : podiumArt.silver}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={s.medalNumber}>{row.place}</Text>
                </View>
              </View>
              <Text style={s.label}>{row.display_name}</Text>
              <Text style={s.score}>{row.points.toLocaleString(uiLocale())} XP</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Figma 238:299. Only members who choose to publish their score appear.
export function Frame14UiLeaderboardScreen() {
  const { c, data, loading } = useLiveData();
  const uid = c.user?.id;
  const joined = !!data.profile.public_ranking;
  const period = c.values.rankingPeriod || 'week';
  const [revision, retry] = useState(0);
  const [name, setName] = useState('');
  const [standings, setStandings] = useState<{ key: string; rows: Standing[]; failed: boolean }>();
  const key = [uid, period, joined, revision].join('/');
  useEffect(() => {
    if (!uid) return;
    let active = true;
    api.get<Standing[]>(`/api/gamification/leaderboard?period=${period}`).then(({ data: rows, error }) => {
      if (active) setStandings({ key, rows: rows ?? [], failed: !!error });
    });
    return () => {
      active = false;
    };
  }, [uid, key, period, data.earnings]);
  const current = standings?.key === key ? standings : undefined;
  const rows = current?.rows ?? [];
  const own = rows.find((row) => row.member_id === uid);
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
      c.refresh();
      retry((i) => i + 1);
    }, true);
  return (
    <Frame id="238:299" width={393} height={852} background="#fff">
      <Surface node="238:301" box={[108, 69, 177, 43]} fill="#a5e0f2" radius={20} />
      <Copy
        node="238:308"
        box={[111, 77, 171, 27]}
        text="Leaderboard"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          textAlign: 'center',
          color: '#294858',
        }}
      />
      <Artwork
        node="238:302"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/b0dc5.svg')}
      />
      <Link node="238:302" box={[23, 69, 43, 43]} to="back" label="Back" />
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
              <SmallButton label={tr('Retry rankings')} onPress={() => retry((v) => v + 1)} />
            ) : rows.length ? (
              <Podium leaders={leaders} open={open} />
            ) : (
              <Text style={s.body}>{tr('No members ranked for this period.')}</Text>
            )}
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
                <SmallButton
                  label={tr(joined ? 'Leave public rankings' : 'Join public rankings')}
                  onPress={toggle}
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
                <Text style={[s.label, s.grow]}>{row.display_name}</Text>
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
  active: { backgroundColor: '#08758b' },
  onActive: { color: '#fff' },
  heading: { ...styles.heading, marginTop: 4 },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, textAlign: 'center', color: '#173e4d' },
  body: { ...styles.body, color: '#355665' },
  podium: { borderRadius: 17, overflow: 'hidden', padding: 14, minHeight: 212, gap: 8 },
  podiumHeading: { color: '#134a5b', fontFamily: 'AfacadFlux_700Bold', fontSize: 16, paddingRight: 30 },
  halo: { position: 'absolute', right: -17, top: -21, width: 100, height: 100 },
  sun: { position: 'absolute', right: 4, top: 6, width: 45, height: 45 },
  leaders: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 7,
    flex: 1,
    paddingTop: 35,
  },
  leader: {
    flex: 1,
    maxWidth: 150,
    minWidth: 0,
    paddingTop: 28,
    paddingHorizontal: 4,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  first: { minHeight: 114 },
  second: { minHeight: 94 },
  third: { minHeight: 82 },
  avatar: {
    position: 'absolute',
    top: -26,
    width: 44,
    height: 44,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  winnerAvatar: { width: 48, height: 48, top: -29 },
  medal: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gold: { width: 24, height: 24, top: -16 },
  medalNumber: { color: '#112733', fontFamily: 'AfacadFlux_700Bold', fontSize: 13 },
  initials: { color: '#142e38', fontFamily: 'AfacadFlux_700Bold', fontSize: 15 },
  rowAvatar: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  place: { fontSize: 20, fontFamily: 'AfacadFlux_700Bold', color: '#1c5263' },
  score: { color: '#176375', fontFamily: 'AfacadFlux_700Bold', fontSize: 15 },
  personal: {
    backgroundColor: '#e5f5f0',
    borderColor: '#b3d6ce',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: '#d2dee2',
  },
  grow: { flex: 1, textAlign: 'left' },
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
