import { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import qrcode from 'qrcode-generator';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr, trCount } from '../../i18n/messages';
import { k } from './EventFormKit';
import { styles, useLiveData } from './live';
import { loadDonations, loadFundraiser, type FundraiserState } from './fundraiserApi';
import {
  bankName,
  banks,
  groupedVnd,
  maskAccount,
  percent,
  plainAccountName,
  plainAccountNumber,
  vietQrPayload,
  vnd,
  type BankAccount,
  type EventDonation,
  type FundraiserProgress,
} from './vietqr';

// Shared pieces of the event donation flow (Figma: Create Event · Step 3, Generated QR code preview).

/** The event's donation account and totals. `reload` reads them again after a change. */
export function useFundraiser(eventId?: string) {
  const [state, setState] = useState<{ eventId?: string; data?: FundraiserState; error?: string }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!eventId) return;
    let active = true;
    loadFundraiser(eventId).then(({ data, error }) => {
      if (active) setState({ eventId, data: data ?? undefined, error: error?.message });
    });
    return () => {
      active = false;
    };
  }, [eventId, version]);
  const current = state.eventId === eventId ? state : {};
  return { data: current.data, error: current.error, reload: () => setVersion((n) => n + 1) };
}

/** Donations the member can see for the event: the organizer sees all, anyone else their own. */
export function useDonations(eventId: string | undefined, enabled: boolean) {
  const [state, setState] = useState<{ eventId?: string; rows?: EventDonation[] }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!eventId || !enabled) return;
    let active = true;
    loadDonations(eventId).then(({ data }) => {
      if (active && data) setState({ eventId, rows: data });
    });
    return () => {
      active = false;
    };
  }, [eventId, enabled, version]);
  return {
    rows: state.eventId === eventId ? state.rows : undefined,
    reload: () => setVersion((n) => n + 1),
  };
}

export function donationStatus(status: EventDonation['status']) {
  if (status === 'confirmed') return tr('Received');
  if (status === 'rejected') return tr('Not found');
  return tr('Awaiting confirmation');
}
export const statusColor = { pending: '#b37a00', confirmed: '#178b72', rejected: '#d4381a' } as const;

export function QrImage({ payload, size = 112, label }: { payload: string; size?: number; label: string }) {
  const source = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    return qr.createDataURL(6, 8);
  }, [payload]);
  return (
    <Image
      source={{ uri: source }}
      accessibilityLabel={label}
      style={{ width: size, height: size, borderRadius: 8 }}
      contentFit="contain"
    />
  );
}

/** The bank card with its QR. `masked` hides the middle of the account number, as in the preview. */
export function AccountCard({
  account,
  amount,
  code,
  masked = true,
  size = 112,
}: {
  account: BankAccount;
  amount?: number;
  code?: string;
  masked?: boolean;
  size?: number;
}) {
  const payload = vietQrPayload({
    bin: account.bank_bin,
    account: account.account_number,
    amount,
    description: code,
  });
  return (
    <View style={f.card}>
      <View style={f.cardCopy}>
        <Text style={f.bank}>{bankName(account.bank_bin) ?? account.bank_bin}</Text>
        <Text style={f.holder}>{account.account_name}</Text>
        <Text style={f.number}>{masked ? maskAccount(account.account_number) : account.account_number}</Text>
        <View style={f.scan}>
          <Text style={f.scanText}>{tr('Scan QR')}</Text>
        </View>
      </View>
      <View style={f.qrFrame}>
        <QrImage payload={payload} size={size} label={tr('Bank transfer QR code')} />
      </View>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  numeric = false,
  caps = false,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  numeric?: boolean;
  caps?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={k.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#8aa0a8"
        keyboardType={numeric ? 'number-pad' : 'default'}
        autoCapitalize={caps ? 'characters' : 'none'}
        autoCorrect={false}
        style={k.field}
      />
    </View>
  );
}

// Draft keys: `${prefix}Bank`, `${prefix}Account`, `${prefix}Name`, `${prefix}Goal`.
export function FundraiserFields({ prefix, stored }: { prefix: string; stored?: Partial<BankAccount> & { goal_vnd?: number | null } }) {
  const { c } = useLiveData();
  const v = c.values;
  const [choosing, setChoosing] = useState(false);
  const read = (key: string, fallback = '') => v[prefix + key] ?? fallback;
  const set = (key: string, text: string) => c.setValue(prefix + key, text);
  const bin = read('Bank', stored?.bank_bin ?? '');
  const number = read('Account', stored?.account_number ?? '');
  const name = read('Name', stored?.account_name ?? '');
  const goal = read('Goal', stored?.goal_vnd ? groupedVnd(String(stored.goal_vnd)) : '');
  const ready =
    /^[0-9]{6}$/.test(bin) &&
    /^[0-9A-Z]{4,19}$/.test(plainAccountNumber(number)) &&
    plainAccountName(name).length >= 2;
  const known = bankName(bin);
  return (
    <View style={f.form}>
      <View style={{ gap: 4 }}>
        <Field
          label={tr('Bank code')}
          value={bin}
          onChange={(text) => set('Bank', text.replace(/\D/g, '').slice(0, 6))}
          placeholder={tr('eg. 970422')}
          numeric
        />
        <Pressable accessibilityRole="button" onPress={() => setChoosing(!choosing)} hitSlop={8}>
          <Text style={f.link}>
            {known ? `${known} · ` : ''}
            {choosing ? tr('Hide bank list') : tr('Choose your bank')}
          </Text>
        </Pressable>
        {choosing && (
          <View style={f.banks}>
            {banks.map((b) => (
              <Pressable
                key={b.bin}
                accessibilityRole="button"
                accessibilityState={{ selected: b.bin === bin }}
                onPress={() => {
                  set('Bank', b.bin);
                  setChoosing(false);
                }}
                style={[f.chip, b.bin === bin && f.chipOn]}
              >
                <Text style={[f.chipText, b.bin === bin && f.chipTextOn]}>{b.name}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
      <Field
        label={tr('Account number')}
        value={number}
        onChange={(text) => set('Account', text.replace(/[^0-9A-Za-z]/g, '').slice(0, 19))}
        placeholder={tr('eg. 1234567890')}
        numeric
      />
      <Field
        label={tr('Account holder name')}
        value={name}
        onChange={(text) => set('Name', text.toUpperCase())}
        placeholder={tr('eg. NGUYEN VAN A')}
        caps
      />
      <Field
        label={tr('Fundraising goal (VND, optional)')}
        value={goal}
        onChange={(text) => set('Goal', groupedVnd(text))}
        placeholder={tr('eg. 5.000.000')}
        numeric
      />
      <View style={f.preview}>
        <Text style={f.previewTitle}>{tr('Generated QR code preview')}</Text>
        {ready ? (
          <AccountCard
            account={{
              bank_bin: bin,
              account_number: plainAccountNumber(number),
              account_name: plainAccountName(name),
            }}
          />
        ) : (
          <Text style={[styles.body, { textAlign: 'center' }]}>
            {tr('Enter the bank code, account number and name to see the QR code.')}
          </Text>
        )}
      </View>
      <View style={f.note}>
        <Text style={f.noteIcon}>i</Text>
        <Text style={f.noteText}>
          {tr(
            'No QR upload needed. The app generates it from your bank code, account number and name. Scan it with your own bank app to check the name before publishing.',
          )}
        </Text>
      </View>
    </View>
  );
}

export function ProgressCard({
  progress,
  goal,
  children,
}: {
  progress: FundraiserProgress;
  goal: number | null;
  children?: React.ReactNode;
}) {
  const share = percent(progress, goal);
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{tr('Donation campaign')}</Text>
      <Text style={f.raised}>
        {goal
          ? tr('{raised} of {goal}', { raised: vnd(progress.raised_vnd), goal: vnd(goal) })
          : tr('{raised} received', { raised: vnd(progress.raised_vnd) })}
      </Text>
      {share !== null && (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: share }}
          style={f.track}
        >
          <View style={[f.fill, { width: `${share}%` }]} />
        </View>
      )}
      <Text style={styles.body}>
        {[
          share !== null ? tr('{percent}% of goal', { percent: share }) : '',
          trCount(progress.supporters, '{count} confirmed donation', '{count} confirmed donations'),
          progress.pending_vnd ? tr('{amount} awaiting confirmation', { amount: vnd(progress.pending_vnd) }) : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {children}
    </View>
  );
}

/** Copies a value and briefly says so. */
export function CopyRow({ label, value, shown = value }: { label: string; value: string; shown?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('Copy {label}', { label })}
      onPress={async () => {
        await Clipboard.setStringAsync(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      style={f.copyRow}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.body}>{label}</Text>
        <Text selectable style={styles.title}>
          {shown}
        </Text>
      </View>
      <Text style={f.link}>{copied ? tr('Copied') : tr('Copy')}</Text>
    </Pressable>
  );
}

export const f = StyleSheet.create({
  form: { gap: 14 },
  link: { ...styles.body, color: '#07677d', fontFamily: 'AfacadFlux_600SemiBold' },
  banks: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#edfbff' },
  chipOn: { backgroundColor: '#43c4d6' },
  chipText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14, color: '#075e74' },
  chipTextOn: { color: '#fff' },
  preview: { gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#cbe8ee', backgroundColor: '#f2fbfd' },
  previewTitle: { ...styles.title, fontSize: 15, textAlign: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#dff3fa',
  },
  cardCopy: { flex: 1, gap: 4 },
  bank: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#1f2f8c' },
  holder: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14, color: '#1f2f8c' },
  number: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#152a34' },
  scan: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#1d2fd6',
  },
  scanText: { color: '#fff', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 13 },
  qrFrame: { padding: 6, borderRadius: 10, backgroundColor: '#fff' },
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  noteIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    textAlign: 'center',
    lineHeight: 18,
    fontSize: 12,
    color: '#fff',
    backgroundColor: '#43c4d6',
    fontFamily: 'AfacadFlux_700Bold',
  },
  noteText: { ...styles.body, flex: 1, fontSize: 14, lineHeight: 19 },
  raised: { ...styles.title, color: '#06788b' },
  track: { height: 8, borderRadius: 4, backgroundColor: '#dae7e9', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: '#43c4d6' },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
});
