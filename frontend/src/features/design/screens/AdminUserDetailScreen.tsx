import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { formStyles as f } from '../announcementFormStyles';
import { notSetUp } from '../announcementApi';
import { getAdminUser, setAdminUserLock, type AdminUserDetail } from '../adminUsersApi';
import { displayTitle, initialOf, nameOf, roleLabel, roleTone } from '../adminUsersView';
import { screenBg, tones, u } from '../adminUsersStyles';
import { colors } from '../../../theme/tokens';
import { joinedDate } from './AdminUsersScreen';
import { AdminIcon } from '../adminUsersIcons';
import { Mark } from '../CommunityKit';

/** Native Alert, browser confirm on web (same as AdminAnnouncementScreen). */
function ask(heading: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(heading + '\n\n' + message)) onYes();
    return;
  }
  Alert.alert(heading, message, [
    { text: tr('Cancel'), style: 'cancel' },
    { text: action, style: 'destructive', onPress: onYes },
  ]);
}

const signedIn = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(uiLocale(), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : tr('Never signed in');

type Phase = 'loading' | 'ready' | 'error' | 'notSetUp' | 'missing';

// Admin → Users → one account (id in c.values.adminUserId). Counts come from the server;
// nothing here is computed from other members' rows. Lock / unlock only asks to confirm.
// Look follows the Admin home (aqua profile header, grey page, white shadowed cards, group labels).
export function AdminUserDetailScreen() {
  const { c } = useLiveData();
  const id = c.values.adminUserId ?? '';
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string } | null>(null);
  // A ref, not only state: two taps in the same frame both see busy === false.
  const lock = useRef(false);

  const load = useCallback(async () => {
    if (!id) return setPhase('missing');
    const { data, error } = await getAdminUser(id);
    if (error) {
      setPhase(notSetUp(error) && error.code === 'PGRST202' ? 'notSetUp' : error.status === 404 ? 'missing' : 'error');
      return;
    }
    setUser(data);
    setPhase('ready');
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function change(locked: boolean) {
    if (lock.current || !user) return;
    lock.current = true;
    setBusy(true);
    setOutcome(null);
    try {
      const { error } = await setAdminUserLock(user.id, locked);
      if (error) {
        setOutcome({
          ok: false,
          text:
            error.status === 403
              ? tr('This account cannot be locked.')
              : tr('Could not update the account: {message}', { message: error.message }),
        });
      } else {
        setOutcome({ ok: true, text: locked ? tr('Account locked.') : tr('Account unlocked.') });
      }
      // Show what the server now holds, after success or failure.
      await load();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function confirm(locked: boolean) {
    if (!user || lock.current) return;
    const name = nameOf(user);
    if (locked)
      ask(
        tr('Lock this account?'),
        tr('{name} will not be able to sign in or stay signed in until an administrator unlocks the account.', { name }),
        tr('Lock account'),
        () => void change(true),
      );
    else
      ask(tr('Unlock this account?'), tr('{name} will be able to sign in again.', { name }), tr('Unlock account'), () =>
        void change(false),
      );
  }

  // Hiding the button is only a convenience: the server refuses both cases.
  const canLock = !!user && user.id !== c.user?.id && user.role !== 'admin';
  const bottom =
    phase === 'ready' && user && canLock ? (
      <View style={s.footer}>
        <Pressable
          testID="admin-user-lock"
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={() => confirm(!user.locked)}
          style={({ pressed }) => [
            s.button,
            user.locked ? s.unlock : s.lock,
            pressed && u.pressed,
            busy && u.disabled,
          ]}
        >
          {!busy && (
            <AdminIcon name={user.locked ? 'unlock' : 'lock'} size={18} color={user.locked ? '#fff' : red.ink} />
          )}
          <Text style={[s.buttonText, { color: user.locked ? '#fff' : red.ink }]}>
            {busy ? tr('Saving…') : user.locked ? tr('Unlock account') : tr('Lock account')}
          </Text>
        </Pressable>
      </View>
    ) : undefined;

  const tone = user ? tones[roleTone(user.role)] : tones.member;
  const application = user?.application_status ? applicationTone[user.application_status] : notSubmitted;
  const counts = user
    ? [
        {
          key: 'resolved',
          label: tr('Reports resolved'),
          value: user.reports_resolved,
          tone: green,
          icon: <Mark name="check" size={20} color={green.ink} />,
        },
        {
          key: 'rejected',
          label: tr('Reports rejected'),
          value: user.reports_rejected,
          tone: red,
          icon: <Mark name="close" size={20} color={red.ink} />,
        },
        {
          key: 'events',
          label: tr('Events registered'),
          value: user.events_registered,
          tone: teal,
          icon: <AdminIcon name="calendar" size={20} color={teal.ink} />,
        },
      ]
    : [];
  const details = user
    ? [
        {
          key: 'joined',
          label: tr('Joined on'),
          value: joinedDate(user.created_at),
          tone: teal,
          icon: <AdminIcon name="calendar" size={20} color={teal.ink} />,
        },
        {
          key: 'signin',
          label: tr('Last sign-in'),
          value: signedIn(user.last_sign_in_at),
          tone: green,
          icon: <Mark name="clock" size={20} color={green.ink} />,
        },
        ...(user.email
          ? [
              {
                key: 'email',
                label: tr('Email'),
                value: user.email,
                tone: grey,
                icon: <AdminIcon name="mail" size={20} color={grey.ink} />,
              },
            ]
          : []),
      ]
    : [];

  // Horizontal stat card: round tile left, value over caption right.
  const stat = (key: string, label: string, toneOf: Tone, icon: ReactNode, value: ReactNode, spoken: string) => (
    <View key={key} style={[s.card, s.stat]} accessible accessibilityLabel={`${label}: ${spoken}`}>
      <View style={[s.round, { backgroundColor: toneOf.tint }]}>{icon}</View>
      <View style={s.statText}>
        <View style={s.value}>{value}</View>
        <Text style={s.statLabel} numberOfLines={2}>
          {label}
        </Text>
      </View>
    </View>
  );
  const statCards = user
    ? [
        ...counts.map((n) =>
          stat(n.key, n.label, n.tone, n.icon, <Text style={s.number}>{n.value}</Text>, String(n.value)),
        ),
        stat(
          'application',
          tr('Volunteer application'),
          yellow,
          <Mark name="people" size={20} color={yellow.ink} />,
          <Text
            style={[s.valueText, { color: application.ink }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {tr(application.label)}
          </Text>,
          tr(application.label),
        ),
      ]
    : [];

  // Section label with a short aqua accent bar on the left.
  const heading = (title: string) => (
    <View style={s.groupHead}>
      <View style={s.accent} />
      <Text style={s.groupTitle} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );

  return (
    <Frame
      id={c.id}
      width={393}
      height={852}
      background={screenBg}
      toolbar={{ title: tr('User details'), back: () => c.go('admin-users') }}
      bottomControls={bottom}
    >
      {/* Right under the toolbar (its origin); margins are fixed here, not scaled like FlowSection's. */}
      <FlowSection top={116} padding={0}>
        <View style={s.page}>
          {phase !== 'ready' || !user ? (
            phase === 'loading' ? (
              <View style={[s.card, s.state, s.stateCentered]} accessibilityLiveRegion="polite">
                <ActivityIndicator color={teal.ink} />
                <Text style={s.secondary}>{tr('Loading…')}</Text>
              </View>
            ) : (
              <View style={[s.card, s.state]}>
                <Text testID="admin-user-error" accessibilityLiveRegion="assertive" style={[u.outcome, u.failure]}>
                  {phase === 'notSetUp'
                    ? tr('This feature is not set up on the server yet.')
                    : phase === 'missing'
                      ? tr('This account no longer exists.')
                      : tr('Could not load this account.')}
                </Text>
                {phase === 'error' && (
                  <Pressable accessibilityRole="button" onPress={() => void load()} style={f.submit}>
                    <Text style={f.buttonText}>{tr('Try again')}</Text>
                  </Pressable>
                )}
              </View>
            )
          ) : (
            <>
              {/* Profile header: soft aqua card with decorative waves, avatar left, name + pills right. */}
              <View style={s.hero} testID="admin-user-hero">
                <View style={[s.wave, s.waveBig]} pointerEvents="none" />
                <View style={[s.wave, s.waveSmall]} pointerEvents="none" />
                <View style={s.avatarWrap}>
                  <View style={s.avatarRing}>
                    <View style={[s.avatar, tone.tile]}>
                      <Text style={[s.avatarText, tone.initial]}>{initialOf(user)}</Text>
                    </View>
                  </View>
                  <View style={[s.presence, { backgroundColor: user.locked ? red.ink : green.ink }]} />
                </View>
                <View style={s.heroText}>
                  <Text style={s.name} numberOfLines={2} accessibilityRole="header">
                    {displayTitle(user).title}
                  </Text>
                  {!!user.email && (
                    <Text style={s.email} numberOfLines={1} ellipsizeMode="middle">
                      {user.email}
                    </Text>
                  )}
                  <View style={s.pills}>
                    <View style={[s.pill, s.rolePill]}>
                      <Mark name="people" size={14} color={colors.primary} />
                      <Text style={[s.pillText, tone.initial]}>{roleLabel(user.role)}</Text>
                    </View>
                    <View
                      testID="admin-user-status"
                      style={[s.pill, { backgroundColor: user.locked ? red.tint : green.tint }]}
                    >
                      {user.locked ? (
                        <AdminIcon name="lock" size={12} color={red.ink} />
                      ) : (
                        <View style={[s.dot, { backgroundColor: green.ink }]} />
                      )}
                      <Text style={[s.pillText, { color: user.locked ? red.ink : green.ink }]}>
                        {user.locked ? tr('Locked') : tr('Active')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={s.group}>
                {heading(tr('Activity'))}
                <View style={s.grid} testID="admin-user-stats">
                  <View style={s.gridRow}>{statCards.slice(0, 2)}</View>
                  <View style={s.gridRow}>{statCards.slice(2)}</View>
                </View>
              </View>

              <View style={s.group}>
                {heading(tr('Account information'))}
                <View style={[s.card, s.info]} testID="admin-user-info">
                  {details.map((row, i) => (
                    <Fragment key={row.key}>
                      {i > 0 && <View style={s.divider} />}
                      <View style={s.infoRow} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
                        <View style={[s.roundSmall, { backgroundColor: row.tone.tint }]}>{row.icon}</View>
                        <Text style={s.infoLabel} numberOfLines={2}>
                          {row.label}
                        </Text>
                        <Text style={s.infoValue} numberOfLines={1} ellipsizeMode="middle">
                          {row.value}
                        </Text>
                      </View>
                    </Fragment>
                  ))}
                </View>
              </View>

              {!canLock && (
                <View style={s.note}>
                  <AdminIcon name="lock" size={14} color={colors.ink} />
                  <Text style={[s.secondary, s.noteText]}>
                    {user.id === c.user?.id
                      ? tr('You cannot lock your own account.')
                      : tr('Administrator accounts cannot be locked.')}
                  </Text>
                </View>
              )}
            </>
          )}

          {outcome && (
            <Text
              testID="admin-user-outcome"
              accessibilityLiveRegion="assertive"
              style={[u.outcome, outcome.ok ? u.success : u.failure]}
            >
              {outcome.text}
            </Text>
          )}
        </View>
      </FlowSection>
    </Frame>
  );
}

// OceanRescue palette: aqua #43C4D6 accent, light fills with dark ink for status (all already in the app):
//   teal    #E3F6F9 / #006F86 (colors.primary)
//   green   #D9F7ED / #06654C, red #FFE9ED / #992D43, yellow #FFF1CD / #81500B (q34Badge)
//   grey    #E8EDF0 / #3B5563 (chipText)
// Text: titles #091727 (colors.navy); secondary and values #3F596B (colors.ink).
type Tone = { tint: string; ink: string };
const aqua = '#43C4D6';
const teal: Tone = { tint: '#E3F6F9', ink: colors.primary };
const green: Tone = { tint: '#D9F7ED', ink: '#06654C' };
const red: Tone = { tint: '#FFE9ED', ink: '#992D43' };
const yellow: Tone = { tint: '#FFF1CD', ink: '#81500B' };
const grey: Tone = { tint: '#E8EDF0', ink: '#3B5563' };
const applicationTone = {
  pending: { label: 'Pending', ...yellow },
  approved: { label: 'Approved', ...green },
  rejected: { label: 'Rejected', ...red },
} as const;
const notSubmitted = { label: 'Not submitted', ...grey };

// Soft card shadow.
const shadow = (Platform.select({
  web: { boxShadow: '0 2px 12px rgba(9, 23, 39, 0.06)' },
  android: { elevation: 2 },
  default: {
    shadowColor: '#091727',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
  },
}) ?? {}) as ViewStyle;

// Type scale: name 20 Bold · section titles 17 Bold · stat number 22 Bold (stat cards 80 high) · row labels 15 SemiBold ·
// email / values 14 · captions 13 · pills 13 SemiBold.
// Spacing: margin 16, sections 20 apart, title → card 12, grid gap 10, card padding 14–16, radius 16–20.
const s = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 22 },
  card: { backgroundColor: '#fff', borderRadius: 16, ...shadow },
  state: { padding: 16, gap: 12, alignItems: 'stretch' },
  stateCentered: { alignItems: 'center', paddingVertical: 28 },

  // Header
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#DDF3F7',
    overflow: 'hidden',
  },
  wave: { position: 'absolute', borderRadius: 999 },
  waveBig: { width: 220, height: 220, right: -90, top: -40, backgroundColor: '#C8EDF3' },
  waveSmall: { width: 160, height: 160, right: -50, bottom: -90, backgroundColor: '#A5E0F2' },
  avatarWrap: { width: 76, height: 76, flexShrink: 0 },
  avatarRing: {
    flex: 1,
    borderRadius: 38,
    padding: 4,
    backgroundColor: '#fff',
    ...shadow,
  },
  avatar: { flex: 1, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  avatarText: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 28,
    lineHeight: 32,
    textAlign: 'center',
    includeFontPadding: false,
  },
  presence: {
    position: 'absolute',
    right: 2,
    bottom: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#fff',
  },
  heroText: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 25, color: colors.navy },
  email: { marginTop: 2, fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: colors.ink },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rolePill: { backgroundColor: '#fff' },
  pillText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 13, lineHeight: 17 },
  dot: { width: 7, height: 7, borderRadius: 4 },

  // Sections
  group: { gap: 12 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accent: { width: 4, height: 18, borderRadius: 2, backgroundColor: aqua },
  groupTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: colors.navy },

  // Stats
  grid: { gap: 10 },
  gridRow: { flexDirection: 'row', gap: 10 },
  // Every card is the same fixed height; icon and text block are centred vertically, no reserved blank line.
  stat: {
    flex: 1,
    minWidth: 0,
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  statText: { flex: 1, minWidth: 0, justifyContent: 'center' },
  value: { justifyContent: 'center' },
  number: { fontFamily: 'AfacadFlux_700Bold', fontSize: 22, lineHeight: 26, color: colors.navy },
  valueText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 14, lineHeight: 20 },
  statLabel: {
    marginTop: 2,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 13,
    lineHeight: 16,
    color: colors.ink,
  },

  // Account information
  info: { paddingHorizontal: 16, paddingVertical: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 64 },
  roundSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 15,
    lineHeight: 20,
    color: colors.navy,
  },
  infoValue: {
    flexShrink: 1,
    maxWidth: '55%',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 14,
    lineHeight: 18,
    color: colors.ink,
    textAlign: 'right',
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(9,23,39,0.08)', marginLeft: 52 },

  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: grey.tint,
  },
  noteText: { flex: 1 },
  secondary: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 18, color: colors.ink },

  // Footer button
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, backgroundColor: screenBg },
  button: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lock: { backgroundColor: red.tint, borderWidth: 1, borderColor: red.ink },
  unlock: { backgroundColor: colors.primary, ...shadow },
  buttonText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, lineHeight: 20 },
});
