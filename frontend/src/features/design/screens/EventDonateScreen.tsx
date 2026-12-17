import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { DetailPage } from '../DetailPage';
import { k } from '../EventFormKit';
import { recordDonation } from '../fundraiserApi';
import {
  AccountCard,
  CopyRow,
  donationStatus,
  f,
  ProgressCard,
  statusColor,
  useDonations,
  useFundraiser,
} from '../FundraiserKit';
import { styles, useLiveData } from '../live';
import { bankName, groupedVnd, newTransferCode, parseVnd, vnd } from '../vietqr';
import { required, result } from '../workflow';

const presets = [50000, 100000, 200000, 500000];

// Donate to an event: amount → VietQR with the amount and a transfer code → "I've transferred".
// The donation is recorded as awaiting confirmation; the organizer confirms it from their bank app.
export function EventDonateScreen() {
  const { c, data } = useLiveData();
  const v = c.values;
  const event = data.events.find((e) => e.id === v.eventId);
  const { data: state, error, reload } = useFundraiser(event?.id);
  const mine = useDonations(event?.id, !!c.user);
  const fundraiser = state?.fundraiser;
  // 'form' → 'qr' → 'sent'. The id and code stay with one QR so a retry records it once.
  const [stage, setStage] = useState<'form' | 'qr' | 'sent'>('form');
  const amount = (() => {
    try {
      return parseVnd(v.donateAmount);
    } catch {
      return undefined;
    }
  })();
  const name = v.donateName ?? data.profile.display_name ?? '';

  function makeQr() {
    c.run(async () => {
      const value = parseVnd(v.donateAmount);
      if (!value || value < 1000) throw new Error('Nhập số tiền từ 1.000đ trở lên.');
      if (value > 1_000_000_000) throw new Error('Số tiền quá lớn cho một lần chuyển.');
      required(name, 'Nhập tên của bạn.');
      c.setValue('donateId', randomUUID());
      c.setValue('donateCode', newTransferCode());
      setStage('qr');
    });
  }
  function sent() {
    c.run(async () => {
      result(
        await recordDonation(event!.id, {
          id: required(v.donateId, 'Tạo lại mã QR.'),
          donor_name: required(name, 'Nhập tên của bạn.'),
          amount_vnd: amount!,
          note: (v.donateNote ?? '').trim(),
          transfer_code: required(v.donateCode, 'Tạo lại mã QR.'),
        }),
      );
      for (const key of ['donateAmount', 'donateNote', 'donateId', 'donateCode']) c.setValue(key, '');
      setStage('sent');
      reload();
      mine.reload();
    }, true);
  }

  const bottom =
    fundraiser && stage !== 'sent' ? (
      <View style={k.footer}>
        <Pressable accessibilityRole="button" onPress={stage === 'form' ? makeQr : sent} style={k.pinned}>
          <Text style={k.pinnedText}>{stage === 'form' ? tr('Create transfer QR') : tr("I've transferred")}</Text>
        </Pressable>
      </View>
    ) : undefined;

  return (
    <DetailPage
      title={tr('Donate')}
      back={() => (stage === 'qr' ? setStage('form') : c.go('258:735'))}
      bottomControls={bottom}
    >
      {!event || (!state && !error) ? (
        <Text style={styles.body}>{tr('Loading donation campaign…')}</Text>
      ) : !fundraiser ? (
        <Text style={styles.body}>
          {error ? tr('Could not load the donation campaign. Try again.') : tr('This event is not taking donations.')}
        </Text>
      ) : (
        <>
          <Text style={s.title}>{event.title}</Text>
          <ProgressCard progress={state!.progress} goal={fundraiser.goal_vnd} />
          {stage === 'form' && (
            <View style={{ gap: 12 }}>
              <Text style={k.label}>{tr('Amount (VND)')}</Text>
              <View style={f.banks}>
                {presets.map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: amount === value }}
                    onPress={() => c.setValue('donateAmount', groupedVnd(String(value)))}
                    style={[f.chip, amount === value && f.chipOn]}
                  >
                    <Text style={[f.chipText, amount === value && f.chipTextOn]}>{vnd(value)}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                accessibilityLabel={tr('Amount (VND)')}
                value={v.donateAmount ?? ''}
                onChangeText={(text) => c.setValue('donateAmount', groupedVnd(text))}
                placeholder={tr('Other amount')}
                placeholderTextColor="#8aa0a8"
                keyboardType="number-pad"
                style={k.field}
              />
              <Text style={k.label}>{tr('Your name')}</Text>
              <TextInput
                accessibilityLabel={tr('Your name')}
                value={name}
                onChangeText={(text) => c.setValue('donateName', text)}
                maxLength={80}
                style={k.field}
              />
              <Text style={k.label}>{tr('Message (optional)')}</Text>
              <TextInput
                accessibilityLabel={tr('Message (optional)')}
                value={v.donateNote ?? ''}
                onChangeText={(text) => c.setValue('donateNote', text)}
                maxLength={300}
                multiline
                style={[k.field, k.notes]}
              />
              <Text style={styles.body}>
                {tr('Your name and message are shared only with the event organizer.')}
              </Text>
            </View>
          )}
          {stage === 'qr' && !!v.donateCode && (
            <View style={{ gap: 10 }}>
              <Text style={styles.body}>
                {tr('Scan this QR in your bank app. The amount and transfer description are filled in for you.')}
              </Text>
              <AccountCard account={fundraiser} amount={amount} code={v.donateCode} masked={false} size={150} />
              <View style={styles.row}>
                <CopyRow label={tr('Bank')} value={bankName(fundraiser.bank_bin) ?? fundraiser.bank_bin} />
                <CopyRow label={tr('Account number')} value={fundraiser.account_number} />
                <CopyRow label={tr('Account holder')} value={fundraiser.account_name} />
                <CopyRow label={tr('Amount')} value={String(amount ?? '')} shown={vnd(amount ?? 0)} />
                <CopyRow label={tr('Transfer description')} value={v.donateCode} />
              </View>
              <Text style={s.warn}>
                {tr('Keep the transfer description exactly as {code} so the organizer can find your transfer.', {
                  code: v.donateCode,
                })}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setStage('form')} hitSlop={8}>
                <Text style={f.link}>{tr('Change amount')}</Text>
              </Pressable>
            </View>
          )}
          {stage === 'sent' && (
            <View style={styles.row}>
              <Text style={styles.title}>{tr('Thank you!')}</Text>
              <Text style={styles.body}>
                {tr(
                  'Your donation is awaiting confirmation. The organizer confirms it once the transfer appears in their account, and it then counts toward the goal.',
                )}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setStage('form')} hitSlop={8}>
                <Text style={f.link}>{tr('Donate again')}</Text>
              </Pressable>
            </View>
          )}
          {!!mine.rows?.length && (
            <View style={{ gap: 8 }}>
              <Text style={k.label}>{tr('Your donations to this event')}</Text>
              {mine.rows
                .filter((row) => row.donor_id === c.user?.id && !row.manual)
                .map((row) => (
                  <View key={row.id} style={[styles.row, s.line]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>{vnd(row.amount_vnd)}</Text>
                      <Text style={styles.body}>
                        {row.transfer_code} · {new Date(row.created_at).toLocaleDateString(uiLocale())}
                      </Text>
                    </View>
                    <Text style={[s.status, { color: statusColor[row.status] }]}>{donationStatus(row.status)}</Text>
                  </View>
                ))}
            </View>
          )}
        </>
      )}
    </DetailPage>
  );
}

const s = StyleSheet.create({
  title: { ...styles.heading, fontSize: 22, marginTop: 0 },
  warn: { ...styles.body, color: '#8a5a00' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  status: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14 },
});
