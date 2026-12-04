import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { supabase } from '../../../lib/supabase';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { result } from '../workflow';

type Standing = { member_id: string; display_name: string; points: number; place: number };
const periods = [
  ['238:310', 'week', 'This week'],
  ['238:312', 'month', 'This month'],
  ['238:314', 'all', 'All time'],
] as const;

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
    supabase.rpc('ocean_leaderboard', { period }).then(({ data: rows, error }) => {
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
      if (!data.profile.display_name) {
        const display = name.trim();
        if (!display) throw new Error(tr('Enter a public display name.'));
        const created = await supabase.from('ocean_profiles').insert({ id: uid, display_name: display });
        if (created.error?.code !== '23505') result(created);
      }
      result(
        await supabase
          .from('ocean_profiles')
          .update({ public_ranking: !joined })
          .eq('id', uid!)
          .select('id')
          .single(),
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
        <Text accessibilityRole="header" style={s.heading}>
          {tr('Top eco contributors')}
        </Text>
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
              <View style={s.podium}>
                {leaders.map((row) => (
                  <Pressable
                    key={row.member_id}
                    accessibilityRole="button"
                    onPress={() => open(row)}
                    style={[s.leader, row.place === 1 && s.first]}
                  >
                    <Text style={s.place}>#{row.place}</Text>
                    <Text style={s.label}>{row.display_name}</Text>
                    <Text style={s.score}>{row.points.toLocaleString(uiLocale())} XP</Text>
                  </Pressable>
                ))}
              </View>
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
            {rows.slice(3, 100).map((row) => (
              <Pressable
                key={row.member_id}
                accessibilityRole="button"
                onPress={() => open(row)}
                style={s.row}
              >
                <Text style={s.place}>#{row.place}</Text>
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
  podium: {
    padding: 10,
    gap: 6,
    borderRadius: 16,
    backgroundColor: '#dff3f6',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
  leader: {
    flex: 1,
    minWidth: 75,
    minHeight: 100,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 6,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  first: { backgroundColor: '#fff2d7' },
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
