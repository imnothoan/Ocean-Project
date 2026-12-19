import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, uiLocale } from '../../i18n/messages';
import { DetailPage } from './DetailPage';
import type { OpenFundraiser } from './fundraiserApi';
import { f } from './FundraiserKit';
import { styles, useLiveData } from './live';
import { percent, vnd } from './vietqr';
import type { Controller } from './workflow';

const day = 86_400_000;

/** Whole days until the event starts, or null once it has started or ended. */
export function daysLeft(row: Pick<OpenFundraiser, 'event_date' | 'ended_at'>, now = Date.now()) {
  const start = Date.parse(row.event_date);
  if (row.ended_at || start < now) return null;
  return Math.floor((start - now) / day);
}

export function openCampaign(c: Pick<Controller, 'setValue' | 'go'>, row: OpenFundraiser) {
  c.setValue('eventId', row.event_id);
  c.go('258:735');
}

// Figma 258:426 · Donation Campaigns card: a day counter beside the title and VND progress.
export function CampaignRow({
  row,
  onPress,
  detailed = false,
}: {
  row: OpenFundraiser;
  onPress: () => void;
  detailed?: boolean;
}) {
  const share = percent(row, row.goal_vnd);
  const days = daysLeft(row);
  const progress = row.goal_vnd
    ? tr('{raised} of {goal} ({percent}%)', { raised: vnd(row.raised_vnd), goal: vnd(row.goal_vnd), percent: share ?? 0 })
    : tr('{raised} received', { raised: vnd(row.raised_vnd) });
  return (
    <Pressable
      testID={'donation-campaign-' + row.event_id}
      accessibilityRole="button"
      accessibilityLabel={[row.title, progress].join(', ')}
      onPress={onPress}
      style={({ pressed }) => [d.card, pressed && d.pressed]}
    >
      <View style={d.days}>
        {days === null ? (
          <Text style={d.daysLabel}>
            {new Date(row.event_date).toLocaleDateString(uiLocale(), { month: 'short', day: 'numeric' })}
          </Text>
        ) : (
          <>
            <Text style={d.daysNumber}>{days}</Text>
            <Text style={d.daysLabel}>{tr('Days left')}</Text>
          </>
        )}
      </View>
      <View style={d.copy}>
        <Text numberOfLines={2} style={d.title}>
          {row.title}
        </Text>
        <Text style={d.progress}>{progress}</Text>
        {share !== null && (
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: share }}
            style={[f.track, d.track]}
          >
            <View style={[f.fill, { width: `${share}%` }]} />
          </View>
        )}
        {detailed && (
          <Text numberOfLines={2} style={d.detail}>
            {[row.organizer_name && tr('Organized by {name}', { name: row.organizer_name }), row.location]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

// Every event that takes donations, reached from "View all" on Events Home.
export function DonationCampaignsScreen() {
  const { c, data, loading } = useLiveData();
  const rows = data.openFundraisers;
  return (
    <DetailPage title={tr('Donation Campaigns')}>
      {rows.map((row) => (
        <CampaignRow key={row.event_id} row={row} detailed onPress={() => openCampaign(c, row)} />
      ))}
      {!rows.length && (
        <Text style={styles.body}>{loading ? tr('Loading campaigns…') : tr('No donation campaigns yet.')}</Text>
      )}
    </DetailPage>
  );
}

const d = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  pressed: { backgroundColor: '#f2fbfd' },
  days: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: '#edfbff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysNumber: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 18, lineHeight: 21, color: '#102435' },
  daysLabel: { fontFamily: 'AfacadFlux_400Regular', fontSize: 10, lineHeight: 12, color: '#102435', textAlign: 'center' },
  copy: { flex: 1, gap: 3 },
  title: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, lineHeight: 21, color: '#102435' },
  progress: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: '#405a68' },
  track: { marginTop: 2 },
  detail: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 17, color: '#5a7180' },
});
