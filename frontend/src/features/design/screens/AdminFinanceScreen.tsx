import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { edition, tr, trCount, uiLocale } from '../../../i18n/messages';
import { api, type ApiResult } from '../../../lib/api';
import type { OceanEvent } from '../../../lib/services';
import { colors } from '../../../theme/tokens';
import { Frame } from '../components';
import { FlowSection } from '../live';
import { Mark } from '../CommunityKit';
import { chevron } from './Q37Screen';
import { screenBg, u } from '../adminUsersStyles';
import { fs } from '../adminFinanceStyles';
import { campaignTitle } from '../donations';
import { loadFundraiser } from '../fundraiserApi';
import { percent, type FundraiserProgress } from '../vietqr';
import type { Campaign } from '../useProjectData';
import { formatUsd, formatVnd, fundraisingEvents, fundTotals, mapLimit } from '../financeStats';

// Fund & Transparency (Figma 292:4283), admin only (DesignApp adminScreens). Same look as the
// admin hub (Q - 37): white cards, pale rounded icon tiles, dark text, aqua as the only accent.
// A total card, then event fundraisers, then pledge campaigns. Each card has its own loading /
// empty / error, so one failing request leaves the others readable. Only totals are shown: no
// bank accounts, no supporter names.

type EventRow = OceanEvent & { is_example?: boolean | null };
type Phase = 'loading' | 'ready' | 'error';
type Card<T> = { phase: Phase; data: T | null; reload: () => void };
type EventFund = { id: string; title: string; goal: number | null; progress: FundraiserProgress };
type Funds = { rows: EventFund[]; failed: number };
type Update = { id: string; title: string; body: string; title_vi: string | null; body_vi: string | null };

// Pale tile tints, as in the admin hub icons.
const T = {
  aqua: { bg: '#E3F6F9', fg: '#2BA9BC' },
  yellow: { bg: '#FFF4DC', fg: '#E0A93A' },
  mint: { bg: '#E4F5F1', fg: '#4FB3A2' },
  grey: { bg: '#EEF1F3', fg: '#7B92A1' },
};
const INK = '#091727';
const AQUA = '#43C4D6';
const TRACK = '#EEF1F3';

async function need<T>(request: Promise<ApiResult<T>>): Promise<T> {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

/** Runs load whenever version (header refresh) or the card's own retry changes. */
function useCard<T>(load: () => Promise<T>, version: number): Card<T> {
  const [state, setState] = useState<{ phase: Phase; data: T | null }>({ phase: 'loading', data: null });
  const [retry, setRetry] = useState(0);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    let active = true;
    // Keep the last figures on screen while they refresh.
    setState((old) => ({ phase: 'loading', data: old.data }));
    latest.current().then(
      (data) => active && setState({ phase: 'ready', data }),
      () => active && setState({ phase: 'error', data: null }),
    );
    return () => {
      active = false;
    };
  }, [version, retry]);
  return { ...state, reload: useCallback(() => setRetry((n) => n + 1), []) };
}

// Small building blocks ──────────────────────────────────────────────────────────────────────
function Tile({ label, tone = T.aqua, size = 44 }: { label: string; tone?: { bg: string; fg: string }; size?: number }) {
  return (
    <View style={[lv.tile, { width: size, height: size, borderRadius: size / 4, backgroundColor: tone.bg }]}>
      <Text style={[lv.tileText, { color: tone.fg, fontSize: size * 0.4 }]}>{label}</Text>
    </View>
  );
}

/** Short aqua progress bar with its percent on the right, sized to the text column. */
function Bar({ share }: { share: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: Math.min(share, 100), duration: 600, useNativeDriver: false }).start();
  }, [anim, share]);
  return (
    <View style={lv.barRow}>
      <View style={lv.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: share }}>
        <Animated.View
          style={[lv.fill, { width: anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]}
        />
      </View>
      <Text style={lv.pct}>{share}%</Text>
    </View>
  );
}

function Group({ title, count, testID, children }: { title: string; count?: number; testID: string; children: ReactNode }) {
  return (
    <View style={fs.group} testID={testID}>
      <View style={lv.groupHead}>
        <Text style={[fs.groupTitle, lv.flex]} accessibilityRole="header">
          {title}
        </Text>
        {!!count && <Text style={lv.meta}>{count}</Text>}
      </View>
      <View style={[fs.card, lv.card]}>{children}</View>
    </View>
  );
}

function Loading() {
  return (
    <View accessibilityLiveRegion="polite" accessibilityLabel={tr('Loading…')}>
      {[0, 1].map((i) => (
        <View key={i} style={lv.skelRow}>
          <View style={[lv.skel, { width: 44, height: 44, borderRadius: 11 }]} />
          <View style={lv.flex}>
            <View style={[lv.skel, { width: '65%', height: 12 }]} />
            <View style={[lv.skel, { width: '100%', height: 6, marginTop: 10 }]} />
          </View>
        </View>
      ))}
      <View style={fs.stateRow}>
        <ActivityIndicator color={colors.primary} size="small" />
        <Text style={lv.meta}>{tr('Loading…')}</Text>
      </View>
    </View>
  );
}

function Failed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={[fs.state, lv.inline]}>
      <Tile label="!" tone={T.grey} size={36} />
      <Text accessibilityLiveRegion="assertive" style={[u.outcome, u.failure, lv.flex]}>
        {message}
      </Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [fs.retry, pressed && u.pressed]}>
        <Text style={fs.retryText}>{tr('Try again')}</Text>
      </Pressable>
    </View>
  );
}

function Empty({ text, glyph }: { text: string; glyph: string }) {
  return (
    <View style={lv.empty}>
      <Tile label={glyph} tone={T.grey} size={52} />
      <Text style={[lv.meta, lv.center]}>{text}</Text>
    </View>
  );
}

/** Loading and error states shared by every card; children render the data. */
function CardBody<T>({ card, children }: { card: Card<T>; children: (data: T) => ReactNode }) {
  if (card.data !== null) return <>{children(card.data)}</>;
  if (card.phase === 'loading') return <Loading />;
  return <Failed message={tr('Could not load this section.')} onRetry={card.reload} />;
}

// Totals ─────────────────────────────────────────────────────────────────────────────────────
function Totals({ card }: { card: Card<Funds> }) {
  const totals = card.data ? fundTotals(card.data.rows) : null;
  const shown = (text: string) => (totals ? text : card.phase === 'loading' ? '…' : '—');

  // Overall progress across events that set a goal.
  const withGoal = card.data?.rows.filter((r) => r.goal !== null && r.goal > 0) ?? [];
  const goalSum = withGoal.reduce((s, r) => s + (r.goal ?? 0), 0);
  const raisedSum = withGoal.reduce((s, r) => s + r.progress.raised_vnd, 0);
  const overall = goalSum > 0 ? Math.round((raisedSum / goalSum) * 100) : null;

  const raised = shown(formatVnd(totals?.raised ?? 0));
  const small = [
    { label: tr('Awaiting confirmation'), value: shown(formatVnd(totals?.pending ?? 0)) },
    {
      label: tr('Supporters'),
      value: shown((totals?.supporters ?? 0).toLocaleString(uiLocale())),
    },
  ];

  return (
    <View style={[fs.card, lv.card, lv.totals]} testID="finance-totals">
      <View style={lv.top}>
        <Tile label="₫" tone={T.yellow} />
        <View style={lv.flex} accessible accessibilityLabel={`${tr('Total raised')}: ${raised}`}>
          <Text style={lv.meta}>{tr('Total raised')}</Text>
          <Text style={lv.bigValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {raised}
            {overall !== null && (
              <Text style={lv.of}>{'  ' + tr('of {amount}', { amount: formatVnd(goalSum) })}</Text>
            )}
          </Text>
          {overall !== null && <Bar share={overall} />}
        </View>
      </View>

      <View style={lv.split} />

      <View style={lv.smallRow}>
        {small.map((item, index) => (
          <View
            key={item.label}
            style={[lv.smallItem, index > 0 && lv.smallSplit]}
            accessible
            accessibilityLabel={`${item.label}: ${item.value}`}
          >
            <View style={lv.flex}>
              <Text style={lv.smallValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {item.value}
              </Text>
              <Text style={lv.meta} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Event fundraising ──────────────────────────────────────────────────────────────────────────
function FundraiserCard({ card }: { card: Card<Funds> }) {
  return (
    <CardBody card={card}>
      {({ rows, failed }) => (
        <>
          {rows.length
            ? rows.map((row, index) => {
                const share = percent(row.progress, row.goal);
                const { raised_vnd, pending_vnd, supporters } = row.progress;
                const meta = [
                  pending_vnd > 0 && tr('Awaiting confirmation {amount}', { amount: formatVnd(pending_vnd) }),
                  supporters > 0 && trCount(supporters, '{count} supporter', '{count} supporters'),
                ].filter(Boolean);
                const started = raised_vnd > 0 || pending_vnd > 0;
                return (
                  <View key={row.id} style={lv.row} testID={`finance-fund-${row.id}`}>
                    {index > 0 && <View style={lv.divider} />}
                    <View style={lv.top}>
                      <Tile label="₫" />
                      <View style={lv.flex}>
                        <Text style={lv.title} numberOfLines={2}>
                          {row.title}
                        </Text>
                        <Text style={lv.money}>
                          {tr('Raised {amount}', { amount: formatVnd(raised_vnd) })}
                          {row.goal !== null && (
                            <Text style={lv.of}>{'  ' + tr('of {amount}', { amount: formatVnd(row.goal) })}</Text>
                          )}
                        </Text>
                        {share !== null && started && <Bar share={share} />}
                        <Text style={[lv.meta, lv.mt6]}>
                          {started ? meta.join(' · ') : tr('No support yet')}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            : !failed && <Empty glyph="₫" text={tr('No events with a fundraiser yet.')} />}
          {failed > 0 && (
            <Failed
              message={trCount(failed, 'Could not load {count} event.', 'Could not load {count} events.')}
              onRetry={card.reload}
            />
          )}
        </>
      )}
    </CardBody>
  );
}

// Fundraising campaigns ──────────────────────────────────────────────────────────────────────
function CampaignUpdates({ id, version }: { id: string; version: number }) {
  const card = useCard(
    () => need(api.get<Update[]>(`/api/donations/campaigns/${encodeURIComponent(id)}/updates?kind=update`)),
    version,
  );
  return (
    <View style={[fs.updates, lv.updates]}>
      <CardBody card={card}>
        {(updates) =>
          updates.length ? (
            updates.map((update, index) => (
              <View key={update.id} style={lv.tlRow}>
                <View style={lv.tlRail}>
                  <View style={lv.tlDot} />
                  {index < updates.length - 1 && <View style={lv.tlLine} />}
                </View>
                <View style={[fs.rowText, lv.flex, lv.tlBody]}>
                  <Text style={lv.updTitle}>{edition(update.title, update.title_vi)}</Text>
                  <Text style={lv.meta} numberOfLines={4}>
                    {edition(update.body, update.body_vi)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={lv.meta}>{tr('No campaign updates published yet.')}</Text>
          )
        }
      </CardBody>
    </View>
  );
}

function CampaignCard({ card, version }: { card: Card<Campaign[]>; version: number }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <CardBody card={card}>
      {(campaigns) =>
        campaigns.length ? (
          campaigns.map((campaign, index) => {
            const name = campaignTitle(campaign);
            const expanded = open === campaign.id;
            return (
              <View key={campaign.id} style={lv.row}>
                {index > 0 && <View style={lv.divider} />}
                <Pressable
                  testID={`finance-campaign-${campaign.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={tr('Campaign updates') + ': ' + name}
                  onPress={() => setOpen(expanded ? null : campaign.id)}
                  style={({ pressed }) => [fs.rowHead, lv.inline, pressed && u.pressed]}
                >
                  <Tile label={'♥\uFE0E'} tone={T.mint} />
                  <View style={[fs.rowText, lv.flex]}>
                    <Text style={lv.title} numberOfLines={2}>
                      {name}
                    </Text>
                    {!!campaign.organizer && (
                      <Text style={lv.meta} numberOfLines={1}>
                        {campaign.organizer}
                      </Text>
                    )}
                    {campaign.goal_usd !== null && campaign.goal_usd !== undefined && (
                      <Text style={[fs.amount, lv.amount]}>
                        {tr('Goal {amount}', { amount: formatUsd(Number(campaign.goal_usd)) })}
                      </Text>
                    )}
                  </View>
                  <View style={[fs.chevron, expanded && fs.chevronOpen]}>{chevron}</View>
                </Pressable>
                {expanded && <CampaignUpdates id={campaign.id} version={version} />}
              </View>
            );
          })
        ) : (
          <Empty glyph={'♥\uFE0E'} text={tr('No fundraising campaigns yet.')} />
        )
      }
    </CardBody>
  );
}

export function AdminFinanceScreen() {
  const [version, setVersion] = useState(0);

  const funds = useCard(async (): Promise<Funds> => {
    const list = fundraisingEvents(await need(api.get<EventRow[]>('/api/events?scope=all')));
    const results = await mapLimit(list, 5, async (event): Promise<EventFund | null> => {
      const { data, error } = await loadFundraiser(event.id);
      if (error) {
        if (error.status === 404) return null; // No fundraiser for this event.
        throw error;
      }
      // Keep only the goal and totals: the bank account in the reply is never kept or shown.
      return data.fundraiser
        ? { id: event.id, title: event.title, goal: data.fundraiser.goal_vnd, progress: data.progress }
        : null;
    });
    const rows = results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
    const failures = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (list.length && failures.length === list.length) throw failures[0].reason;
    return { rows, failed: failures.length };
  }, version);

  const campaigns = useCard(() => need(api.get<Campaign[]>('/api/donations/campaigns')), version);

  const busy = funds.phase === 'loading' || campaigns.phase === 'loading';

  return (
    <Frame
      id="292:4283"
      width={393.0}
      height={852}
      background={screenBg}
      toolbar={{
        title: 'Fund & Transparency',
        backId: '292:4287',
        trailing: (
          <Pressable
            testID="finance-refresh"
            accessibilityRole="button"
            accessibilityLabel={tr('Refresh')}
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={() => setVersion((n) => n + 1)}
            style={({ pressed }) => [fs.refresh, (pressed || busy) && u.pressed]}
          >
            <Mark name="repost" size={22} color="#21475c" />
          </Pressable>
        ),
      }}
    >
      <FlowSection top={116} padding={0}>
        <View style={[fs.page, lv.page]}>
          <Totals card={funds} />
          <Group title={tr('Event fundraising')} count={funds.data?.rows.length} testID="finance-funds">
            <FundraiserCard card={funds} />
          </Group>
          <Group title={tr('Fundraising campaigns')} count={campaigns.data?.length} testID="finance-campaigns">
            <CampaignCard card={campaigns} version={version} />
          </Group>
        </View>
      </FlowSection>
    </Frame>
  );
}

const lv = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  mt6: { marginTop: 8 },
  title: { color: INK, fontSize: 16, fontWeight: '700', lineHeight: 22 },
  meta: { color: '#5E7585', fontSize: 13, lineHeight: 18 },
  updTitle: { color: INK, fontSize: 15, fontWeight: '600', marginBottom: 2 },
  row: { paddingVertical: 16 },
  page: { paddingBottom: 140 },

  // Cards, like the admin hub
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
    shadowColor: INK,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 12 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  tileText: { fontWeight: '700' },

  // Totals
  totals: { gap: 16, paddingVertical: 18 },
  bigValue: { color: INK, fontSize: 26, fontWeight: '700', marginTop: 4 },
  money: { color: INK, fontSize: 15, fontWeight: '600', marginTop: 6 },
  of: { color: '#7B92A1', fontSize: 13, fontWeight: '400' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E3E8EB', marginTop: -16, marginBottom: 16 },
  split: { height: StyleSheet.hairlineWidth, backgroundColor: '#E3E8EB' },
  smallRow: { flexDirection: 'row' },
  smallItem: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  smallSplit: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: '#E3E8EB', paddingLeft: 16 },
  smallValue: { color: INK, fontSize: 17, fontWeight: '700' },

  // Rows
  amount: { color: INK, fontWeight: '600' },
  pct: { color: '#2BA9BC', fontSize: 14, fontWeight: '700' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: TRACK, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: AQUA },

  // States
  empty: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  skelRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  skel: { backgroundColor: TRACK, borderRadius: 6 },

  // Updates timeline
  updates: { paddingLeft: 58, marginTop: 12 },
  tlRow: { flexDirection: 'row', gap: 10 },
  tlRail: { width: 10, alignItems: 'center' },
  tlDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: AQUA, marginTop: 5 },
  tlLine: { flex: 1, width: 1, backgroundColor: '#D5EEF2', marginVertical: 2 },
  tlBody: { paddingBottom: 14 },
});
