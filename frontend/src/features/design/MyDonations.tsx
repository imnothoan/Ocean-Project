import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr, trCount, uiLocale } from '../../i18n/messages';
import { DetailPage } from './DetailPage';
import { statusColor } from './FundraiserKit';
import { styles, useLiveData } from './live';
import type { MyDonation } from './useProjectData';
import { vnd } from './vietqr';

export const donationFilters = ['all', 'confirmed', 'pending'] as const;
export type DonationFilter = (typeof donationFilters)[number];
const filterLabels: Record<DonationFilter, string> = { all: 'All', confirmed: 'Confirmed', pending: 'Pending' };
const statusLabels: Record<MyDonation['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  rejected: 'Rejected',
};

/** The member's own donations, newest first, with the confirmed total shown in the header. */
export function myDonationList(rows: MyDonation[], filter: DonationFilter) {
  const confirmed = rows.filter((r) => r.status === 'confirmed');
  return {
    total: confirmed.reduce((sum, r) => sum + Number(r.amount_vnd), 0),
    count: confirmed.length,
    shown: rows
      .filter((r) => filter === 'all' || r.status === filter)
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id)),
  };
}

// Reached from the Donated tile on Eco-Impact Metrics (311:1280).
export function MyDonationsScreen() {
  const { c, data, loading } = useLiveData();
  const filter = (donationFilters as readonly string[]).includes(c.values.myDonationFilter ?? '')
    ? (c.values.myDonationFilter as DonationFilter)
    : 'all';
  const rows = data.myDonations;
  const { total, count, shown } = myDonationList(rows ?? [], filter);
  return (
    <DetailPage title={tr('My donations')}>
      <View testID="my-donations-list" style={d.summary}>
        <Text style={d.total}>{rows ? vnd(total) : '…'}</Text>
        <Text style={styles.body}>{trCount(count, '{count} confirmed donation', '{count} confirmed donations')}</Text>
      </View>
      <View accessibilityRole="tablist" style={d.filters}>
        {donationFilters.map((key) => {
          const on = key === filter;
          return (
            <Pressable
              key={key}
              testID={'my-donations-filter-' + key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => c.setValue('myDonationFilter', key)}
              style={[d.chip, on && d.chipOn]}
            >
              <Text style={[d.chipText, on && d.chipTextOn]}>{tr(filterLabels[key])}</Text>
            </Pressable>
          );
        })}
      </View>
      {shown.map((row) => (
        <Pressable
          key={row.id}
          testID={'my-donations-row-' + row.id}
          accessibilityRole="button"
          accessibilityLabel={[row.event_title, vnd(row.amount_vnd), tr(statusLabels[row.status])].join(', ')}
          onPress={() => {
            c.setValue('eventId', row.event_id);
            c.go('258:735');
          }}
          style={({ pressed }) => [d.card, pressed && d.pressed]}
        >
          <View style={d.text}>
            <Text numberOfLines={2} style={d.title}>
              {row.event_title}
            </Text>
            <Text style={d.meta}>
              {[new Date(row.created_at).toLocaleDateString(uiLocale()), row.event_location].filter(Boolean).join(' · ')}
            </Text>
            <Text selectable style={d.code}>
              {row.transfer_code}
            </Text>
          </View>
          <View style={d.side}>
            <Text style={d.amount}>{vnd(row.amount_vnd)}</Text>
            <View style={[d.status, { borderColor: statusColor[row.status] }]}>
              <Text style={[d.statusText, { color: statusColor[row.status] }]}>{tr(statusLabels[row.status])}</Text>
            </View>
          </View>
        </Pressable>
      ))}
      {!shown.length &&
        (!rows && loading ? (
          <Text style={styles.body}>{tr('Loading donations…')}</Text>
        ) : (
          <View style={d.empty}>
            <Text style={styles.body}>
              {rows?.length ? tr('Nothing here yet.') : tr('You have not donated to an event yet.')}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => c.go('donation-campaigns')} style={d.cta}>
              <Text style={d.ctaText}>{tr('Browse donation campaigns')}</Text>
            </Pressable>
          </View>
        ))}
    </DetailPage>
  );
}

const d = StyleSheet.create({
  summary: { padding: 14, borderRadius: 12, backgroundColor: '#edfbff', gap: 2 },
  total: { fontFamily: 'AfacadFlux_700Bold', fontSize: 26, lineHeight: 32, color: '#06788b' },
  filters: { flexDirection: 'row', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 18, backgroundColor: '#eef3f4' },
  chipOn: { backgroundColor: '#43c4d6' },
  chipText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, color: '#193645' },
  chipTextOn: { color: '#fff' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#c9d5de',
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  pressed: { backgroundColor: '#f2fbfd' },
  text: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, lineHeight: 21, color: '#102435' },
  meta: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: '#5a7180' },
  code: { fontFamily: 'AfacadFlux_700Bold', fontSize: 14, color: '#06788b', letterSpacing: 1 },
  side: { alignItems: 'flex-end', gap: 6 },
  amount: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#102435' },
  status: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 13 },
  empty: { gap: 10, alignItems: 'flex-start' },
  cta: { minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 22, backgroundColor: '#43c4d6' },
  ctaText: { color: '#fff', fontFamily: 'AfacadFlux_700Bold', fontSize: 16 },
});
