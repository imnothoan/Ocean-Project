import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { DetailPage } from '../DetailPage';
import { k } from '../EventFormKit';
import { recordCashDonation, reviewDonation } from '../fundraiserApi';
import { donationStatus, f, ProgressCard, statusColor, useDonations, useFundraiser } from '../FundraiserKit';
import { styles, useLiveData } from '../live';
import { bankName, groupedVnd, maskAccount, parseVnd, vnd, type EventDonation } from '../vietqr';
import { required, result } from '../workflow';

const tabs: Array<[EventDonation['status'], string]> = [
  ['pending', 'Awaiting'],
  ['confirmed', 'Received'],
  ['rejected', 'Not found'],
];

// Organizer: match each pending donation's transfer code against the bank app, then confirm it.
// Only confirmed donations count toward the goal.
export function EventDonationsScreen() {
  const { c, data } = useLiveData();
  const v = c.values;
  const event = data.events.find((e) => e.id === v.eventId && !!c.user && e.owner_id === c.user.id);
  const { data: state, reload } = useFundraiser(event?.id);
  const donations = useDonations(event?.id, !!event);
  const [tab, setTab] = useState<EventDonation['status']>('pending');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState('');
  const rows = donations.rows ?? [];
  const shown = rows.filter((row) => row.status === tab);

  const refresh = () => {
    reload();
    donations.reload();
  };
  function review(row: EventDonation, status: EventDonation['status']) {
    setBusy(row.id);
    c.run(async () => {
      try {
        result(await reviewDonation(row.id, status));
        refresh();
      } finally {
        setBusy('');
      }
    }, true);
  }
  function addCash() {
    c.run(async () => {
      const amount = parseVnd(v.cashAmount);
      if (!amount || amount < 1000) throw new Error('Nhập số tiền từ 1.000đ trở lên.');
      result(
        await recordCashDonation(event!.id, {
          donor_name: required(v.cashName, 'Nhập tên người ủng hộ.'),
          amount_vnd: amount,
          note: (v.cashNote ?? '').trim(),
        }),
      );
      for (const key of ['cashName', 'cashAmount', 'cashNote']) c.setValue(key, '');
      setAdding(false);
      setTab('confirmed');
      refresh();
    }, true);
  }

  return (
    <DetailPage title={tr('Donations')} back={() => c.go('258:1389')}>
      {!event ? (
        <Text style={styles.body}>{tr('Choose an event you organize.')}</Text>
      ) : !state ? (
        <Text style={styles.body}>{tr('Loading donation campaign…')}</Text>
      ) : (
        <>
          <Text style={s.title}>{event.title}</Text>
          {state.fundraiser ? (
            <ProgressCard progress={state.progress} goal={state.fundraiser.goal_vnd}>
              <Text style={styles.body}>
                {tr('Receiving account: {bank} · {account} · {name}', {
                  bank: bankName(state.fundraiser.bank_bin) ?? state.fundraiser.bank_bin,
                  account: maskAccount(state.fundraiser.account_number),
                  name: state.fundraiser.account_name,
                })}
              </Text>
            </ProgressCard>
          ) : (
            <Text style={styles.body}>
              {tr('Donations are off for this event. Add a bank account in Edit event to turn them on.')}
            </Text>
          )}
          <Text style={styles.body}>
            {tr(
              'Open your bank app and look for each transfer code in the transfer descriptions. Confirm the ones you received.',
            )}
          </Text>
          <View accessibilityRole="tablist" style={s.tabs}>
            {tabs.map(([status, label]) => {
              const count = rows.filter((row) => row.status === status).length;
              const on = tab === status;
              return (
                <Pressable
                  key={status}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTab(status)}
                  style={[k.wide, on && k.wideOn]}
                >
                  <Text style={[k.wideLabel, on && k.wideLabelOn]}>
                    {tr(label)} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!donations.rows ? (
            <Text style={styles.body}>{tr('Loading donations…')}</Text>
          ) : !shown.length ? (
            <Text style={styles.body}>{tr('Nothing here yet.')}</Text>
          ) : (
            shown.map((row) => (
              <View key={row.id} style={styles.row}>
                <View style={s.head}>
                  <Text style={[styles.title, { flex: 1 }]}>{vnd(row.amount_vnd)}</Text>
                  <Text style={[s.status, { color: statusColor[row.status] }]}>{donationStatus(row.status)}</Text>
                </View>
                <Text selectable style={s.code}>
                  {row.manual ? tr('Recorded by you') : row.transfer_code}
                </Text>
                <Text style={styles.body}>
                  {row.donor_name} · {new Date(row.created_at).toLocaleString(uiLocale())}
                </Text>
                {!!row.note && <Text style={styles.body}>“{row.note}”</Text>}
                <View style={styles.actions}>
                  {row.status === 'pending' ? (
                    <>
                      <Action label={tr('Received')} strong disabled={busy === row.id} onPress={() => review(row, 'confirmed')} />
                      <Action label={tr('Not found')} disabled={busy === row.id} onPress={() => review(row, 'rejected')} />
                    </>
                  ) : row.manual && row.status === 'confirmed' ? (
                    <Action label={tr('Remove from total')} disabled={busy === row.id} onPress={() => review(row, 'rejected')} />
                  ) : (
                    <Action label={tr('Undo')} disabled={busy === row.id} onPress={() => review(row, 'pending')} />
                  )}
                </View>
              </View>
            ))
          )}
          {state.fundraiser &&
            (adding ? (
              <View style={[styles.row, { gap: 10 }]}>
                <Text style={styles.title}>{tr('Record a cash donation')}</Text>
                <TextInput
                  accessibilityLabel={tr('Donor name')}
                  placeholder={tr('Donor name')}
                  placeholderTextColor="#8aa0a8"
                  value={v.cashName ?? ''}
                  onChangeText={(text) => c.setValue('cashName', text)}
                  maxLength={80}
                  style={k.field}
                />
                <TextInput
                  accessibilityLabel={tr('Amount (VND)')}
                  placeholder={tr('Amount (VND)')}
                  placeholderTextColor="#8aa0a8"
                  value={v.cashAmount ?? ''}
                  onChangeText={(text) => c.setValue('cashAmount', groupedVnd(text))}
                  keyboardType="number-pad"
                  style={k.field}
                />
                <TextInput
                  accessibilityLabel={tr('Message (optional)')}
                  placeholder={tr('Message (optional)')}
                  placeholderTextColor="#8aa0a8"
                  value={v.cashNote ?? ''}
                  onChangeText={(text) => c.setValue('cashNote', text)}
                  maxLength={300}
                  style={k.field}
                />
                <View style={styles.actions}>
                  <Action label={tr('Save')} strong onPress={addCash} />
                  <Action label={tr('Cancel')} onPress={() => setAdding(false)} />
                </View>
              </View>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => setAdding(true)} hitSlop={8}>
                <Text style={f.link}>+ {tr('Record a cash donation')}</Text>
              </Pressable>
            ))}
        </>
      )}
    </DetailPage>
  );
}

function Action({
  label,
  onPress,
  strong = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[s.action, strong && s.actionStrong, disabled && { opacity: 0.5 }]}
    >
      <Text style={[s.actionText, strong && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  title: { ...styles.heading, fontSize: 22, marginTop: 0 },
  tabs: { flexDirection: 'row', gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  status: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14 },
  code: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#06788b', letterSpacing: 1 },
  action: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 20, backgroundColor: '#edfbff' },
  actionStrong: { backgroundColor: '#43c4d6' },
  actionText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, color: '#075e74' },
});
