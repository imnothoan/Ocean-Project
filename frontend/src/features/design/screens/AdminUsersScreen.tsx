import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { tr, trCount, uiLocale } from '../../../i18n/messages';
import type { ApiError } from '../../../lib/api';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { formStyles as f, placeholderColor } from '../announcementFormStyles';
import { notSetUp } from '../announcementApi';
import { displayTitle, filterParams, initialOf, roleLabel, roleTone, type UserFilter } from '../adminUsersView';
import { listAdminUsers, type AdminUserRow } from '../adminUsersApi';
import { screenBg, tones, u } from '../adminUsersStyles';
import { chevron } from './Q37Screen';
import { colors } from '../../../theme/tokens';
import { AdminIcon } from '../adminUsersIcons';

// One chip at a time; filterParams turns it into the role / status the server already takes.
const filters: { value: UserFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'admin', label: 'Admin' },
  { value: 'ctv', label: 'CTV' },
  { value: 'member', label: 'Member' },
  { value: 'locked', label: 'Locked' },
];

// ScreenHeader.tsx Magnifier, copied: that file keeps it private.
const magnifier = (
  <Svg width={22} height={22} viewBox="0 0 24 24" stroke="#234d62" strokeLinecap="round" fill="none" strokeWidth={2}>
    <Circle cx={10.5} cy={10.5} r={7.25} />
    <Path d="m16 16 5 5" />
  </Svg>
);

/** Name, Admin / CTV pill and red "Locked" pill: the name is cut with "…" first, the pills never. */
export function NameLine({
  name,
  role,
  locked,
  lines = 1,
}: {
  name: string;
  role: string | null | undefined;
  locked: boolean;
  lines?: number;
}) {
  const tone = tones[roleTone(role)];
  return (
    <View style={u.nameLine}>
      <Text style={[u.title, u.name]} numberOfLines={lines}>
        {name}
      </Text>
      {tone.pill && (
        <View style={[u.pill, u.badge, tone.tile]}>
          <Text style={[u.pillText, tone.initial]} numberOfLines={1}>
            {roleLabel(role)}
          </Text>
        </View>
      )}
      {locked && (
        <View style={[u.pill, u.badge, u.locked, u.lockedPill]}>
          <AdminIcon name="lock" size={14} color="#992D43" />
          <Text style={[u.pillText, u.lockedText]} numberOfLines={1}>
            {tr('Locked')}
          </Text>
        </View>
      )}
    </View>
  );
}

type Phase = 'loading' | 'ready' | 'error' | 'notSetUp' | 'forbidden';

export const joinedDate = (iso: string) =>
  new Date(iso).toLocaleDateString(uiLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' });

function phaseOf(error: ApiError): Phase {
  if (notSetUp(error)) return 'notSetUp';
  return error.status === 403 ? 'forbidden' : 'error';
}

// Admin → Users (from Q-37). Letter avatars only; the server reads auth.users and pages by 20.
// Grey screen, one white card per user (Q's reference), fixed 16 margin as on the detail screen;
// see adminUsersStyles.ts. Same frame as DetailPage (DetailPage.tsx), which only offers white.
export function AdminUsersScreen() {
  const { c } = useLiveData();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<UserFilter>('all');
  const { role, status } = useMemo(() => filterParams(filter), [filter]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle');
  // Only the newest request may change the list: typing quickly starts several.
  const latest = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const load = useCallback(
    async (offset: number) => {
      const ticket = ++latest.current;
      if (offset === 0) setPhase('loading');
      else setMore('loading');
      const { data, error } = await listAdminUsers({ q: query, role, status, offset });
      if (ticket !== latest.current) return;
      if (error) {
        if (offset === 0) setPhase(phaseOf(error));
        else setMore('error');
        return;
      }
      setUsers((old) => (offset === 0 ? data.users : [...old, ...data.users.filter((n) => !old.some((o) => o.id === n.id))]));
      setNext(data.next_offset);
      setPhase('ready');
      setMore('idle');
    },
    [query, role, status],
  );

  useEffect(() => {
    void load(0);
  }, [load]);

  function open(user: AdminUserRow) {
    c.setValue('adminUserId', user.id);
    c.go('admin-user');
  }

  const filtered = !!query || filter !== 'all';

  return (
    <Frame
      id={c.id}
      width={393}
      height={852}
      background={screenBg}
      toolbar={{ title: tr('Users'), back: () => c.go('722:6967') }}
    >
      {/* Right under the toolbar (its origin); margins are fixed here, not scaled like FlowSection's. */}
      <FlowSection top={116} padding={0}>
        <View style={s.page}>
          <View style={[u.search, focused && f.focused]}>
            <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {magnifier}
            </View>
            <TextInput
              testID="admin-users-search"
              accessibilityLabel={tr('Search by name or email')}
              value={text}
              onChangeText={setText}
              maxLength={100}
              placeholder={tr('Search by name or email')}
              placeholderTextColor={placeholderColor}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={f.input}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={u.chipRow}
            accessibilityRole="radiogroup"
          >
            {filters.map((o) => {
              const on = o.value === filter;
              return (
                <Pressable
                  key={o.value}
                  testID={`admin-users-filter-${o.value}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setFilter(o.value)}
                  style={[u.chip, on && u.chipOn]}
                >
                  <Text style={[u.chipText, on && u.chipTextOn]}>{tr(o.label)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {phase === 'loading' ? (
            <View style={s.state} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text style={u.meta}>{tr('Loading…')}</Text>
            </View>
          ) : phase !== 'ready' ? (
            <View style={s.state}>
              <Text testID="admin-users-error" accessibilityLiveRegion="assertive" style={[u.outcome, u.failure]}>
                {phase === 'notSetUp'
                  ? tr('This feature is not set up on the server yet.')
                  : phase === 'forbidden'
                    ? tr('Only administrators can manage users.')
                    : tr('Could not load users.')}
              </Text>
              {phase === 'error' && (
                <Pressable accessibilityRole="button" onPress={() => void load(0)} style={f.submit}>
                  <Text style={f.buttonText}>{tr('Try again')}</Text>
                </Pressable>
              )}
            </View>
          ) : users.length === 0 ? (
            <Text testID="admin-users-empty" style={[u.meta, s.empty]}>
              {filtered ? tr('No users match these filters.') : tr('No users yet.')}
            </Text>
          ) : (
            <View style={s.results}>
              <Text testID="admin-users-count" style={u.meta}>
                {next !== null
                  ? tr('{count}+ users', { count: users.length })
                  : trCount(users.length, '{count} user', '{count} users')}
              </Text>
              <View style={s.list} testID="admin-users-list">
                {users.map((user) => {
                  const { title: name, fromEmail } = displayTitle(user);
                  const joined = tr('Joined {date}', { date: joinedDate(user.created_at) });
                  const meta = fromEmail || !user.email ? joined : `${user.email} · ${joined}`;
                  const tone = tones[roleTone(user.role)];
                  return (
                    <Pressable
                      key={user.id}
                      testID={`admin-user-${user.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={[name, user.email, roleLabel(user.role), joined, user.locked ? tr('Locked') : '']
                        .filter(Boolean)
                        .join(', ')}
                      onPress={() => open(user)}
                      style={({ pressed }) => [s.card, pressed && u.pressed]}
                    >
                      <View style={[u.avatar, tone.tile]}>
                        <Text style={[u.initial, tone.initial]}>{initialOf(user)}</Text>
                      </View>
                      <View style={u.text}>
                        <NameLine name={name} role={user.role} locked={user.locked} />
                        <Text style={u.meta} numberOfLines={1}>
                          {meta}
                        </Text>
                      </View>
                      <View style={u.chevron}>{chevron}</View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {phase === 'ready' && next !== null && (
            <Pressable
              testID="admin-users-more"
              accessibilityRole="button"
              accessibilityState={{ busy: more === 'loading', disabled: more === 'loading' }}
              disabled={more === 'loading'}
              onPress={() => void load(next)}
              style={[f.submit, more === 'loading' && u.disabled]}
            >
              <Text style={f.buttonText}>{more === 'loading' ? tr('Loading…') : tr('Load more')}</Text>
            </Pressable>
          )}
          {more === 'error' && (
            <Text accessibilityLiveRegion="assertive" style={[u.outcome, u.failure]}>
              {tr('Could not load more users. Try again.')}
            </Text>
          )}
        </View>
      </FlowSection>
    </Frame>
  );
}

// Spacing Q approved (same numbers as the detail screen): margin 16, 16 on top, 24 at the end,
// 12 between search, chips, results and cards, 8 from the count to the first card; card padding
// 16 × 12 with 12 between avatar and text.
const s = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 12 },
  results: { gap: 8 },
  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  state: { gap: 12, alignItems: 'stretch' },
  empty: { textAlign: 'center' },
});
