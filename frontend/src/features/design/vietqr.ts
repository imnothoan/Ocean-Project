// VietQR (NAPAS 247) transfer codes, built on the phone: no QR upload and no outside service.
// The payload follows EMVCo merchant-presented QR: each field is ID + 2-digit length + value,
// closed by a CRC-16/CCITT-FALSE checksum. Bank apps read the bank, account, amount and
// transfer description from it; the holder's name is not part of the payload.

export type Bank = { bin: string; name: string };

// Draft keys of the donation account on Edit event.
export const editFundKeys = ['editFundBank', 'editFundAccount', 'editFundName', 'editFundGoal'];

// Common Vietnamese banks and their NAPAS identification numbers.
export const banks: Bank[] = [
  { bin: '970422', name: 'MB Bank' },
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970416', name: 'ACB' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970403', name: 'Sacombank' },
  { bin: '970437', name: 'HDBank' },
  { bin: '970441', name: 'VIB' },
  { bin: '970443', name: 'SHB' },
  { bin: '970431', name: 'Eximbank' },
  { bin: '970426', name: 'MSB' },
  { bin: '970440', name: 'SeABank' },
  { bin: '970448', name: 'OCB' },
  { bin: '970449', name: 'LPBank' },
  { bin: '970428', name: 'Nam A Bank' },
  { bin: '970409', name: 'Bac A Bank' },
  { bin: '970425', name: 'ABBANK' },
  { bin: '970454', name: 'BVBank' },
  { bin: '970412', name: 'PVcomBank' },
  { bin: '970452', name: 'KienlongBank' },
  { bin: '970427', name: 'VietABank' },
  { bin: '970419', name: 'NCB' },
  { bin: '970400', name: 'Saigonbank' },
  { bin: '970438', name: 'BaoViet Bank' },
  { bin: '970433', name: 'Vietbank' },
];

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** "OCP" and six characters without look-alikes (no I, O, 0 or 1). */
export function newTransferCode(random: () => number = Math.random) {
  let code = 'OCP';
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  return code;
}

export const bankName = (bin: string) => banks.find((b) => b.bin === bin)?.name;

/** Banks print the holder's name in upper case without Vietnamese diacritics. */
export function plainAccountName(raw: string) {
  return raw
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const plainAccountNumber = (raw: string) => raw.replace(/\s+/g, '').toUpperCase();

export type BankAccount = { bank_bin: string; account_number: string; account_name: string };

/** Throws a readable message when the account cannot make a working QR code. */
export function checkAccount(input: { bank_bin?: string; account_number?: string; account_name?: string }): BankAccount {
  const bin = (input.bank_bin ?? '').trim();
  if (!/^[0-9]{6}$/.test(bin)) throw new Error('Mã ngân hàng gồm 6 chữ số, ví dụ 970422.');
  const number = plainAccountNumber(input.account_number ?? '');
  if (!/^[0-9A-Z]{4,19}$/.test(number)) throw new Error('Kiểm tra lại số tài khoản.');
  const name = plainAccountName(input.account_name ?? '');
  if (name.length < 2 || name.length > 70) throw new Error('Nhập tên chủ tài khoản.');
  return { bank_bin: bin, account_number: number, account_name: name };
}

const field = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value;

export function crc16(text: string) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** The text to encode in the QR. With an amount it is a one-off (dynamic) code. */
export function vietQrPayload({
  bin,
  account,
  amount,
  description,
}: {
  bin: string;
  account: string;
  amount?: number;
  description?: string;
}) {
  const payee = field('00', bin) + field('01', account);
  const merchant = field('00', 'A000000727') + field('01', payee) + field('02', 'QRIBFTTA');
  const info = description ? field('62', field('08', description)) : '';
  const body =
    field('00', '01') +
    field('01', amount ? '12' : '11') +
    field('38', merchant) +
    field('53', '704') +
    (amount ? field('54', String(Math.round(amount))) : '') +
    field('58', 'VN') +
    info +
    '6304';
  return body + crc16(body);
}

/** "03*****344": keeps the first two and last three characters. */
export function maskAccount(account: string) {
  if (account.length <= 5) return account;
  return account.slice(0, 2) + '*'.repeat(account.length - 5) + account.slice(-3);
}

export const vnd = (amount: number) => new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + 'đ';

/** Whole đồng typed with or without thousands separators. Returns undefined when blank. */
export function parseVnd(raw: string | undefined) {
  const input = (raw ?? '').replace(/[.,\s₫đ]/gi, '');
  if (!input) return undefined;
  if (!/^\d{1,13}$/.test(input)) throw new Error('Nhập số tiền bằng chữ số.');
  return Number(input);
}

export const groupedVnd = (raw: string) => {
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits ? new Intl.NumberFormat('vi-VN').format(Number(digits)) : '';
};

export type Fundraiser = BankAccount & { event_id: string; goal_vnd: number | null };
export type FundraiserProgress = { raised_vnd: number; pending_vnd: number; supporters: number };
export type EventDonation = {
  id: string;
  event_id: string;
  donor_id: string;
  donor_name: string;
  amount_vnd: number;
  note: string;
  transfer_code: string;
  status: 'pending' | 'confirmed' | 'rejected';
  manual: boolean;
  created_at: string;
  reviewed_at: string | null;
};

export function percent(progress: FundraiserProgress, goal: number | null) {
  if (!goal) return null;
  return Math.min(100, Math.floor((progress.raised_vnd / goal) * 100));
}

/**
 * The donation account typed in a form (draft keys `${prefix}Bank|Account|Name|Goal`).
 * Undefined when every field is blank, so the event has no fundraiser. `stored` fills
 * fields the person has not touched yet (Edit event).
 */
export function fundraiserDraft(
  values: Record<string, string | undefined>,
  prefix: string,
  stored?: (BankAccount & { goal_vnd: number | null }) | null,
) {
  const read = (key: string, fallback: string) => values[prefix + key] ?? fallback;
  const draft = {
    bank_bin: read('Bank', stored?.bank_bin ?? ''),
    account_number: read('Account', stored?.account_number ?? ''),
    account_name: read('Name', stored?.account_name ?? ''),
    goal: read('Goal', stored?.goal_vnd ? String(stored.goal_vnd) : ''),
  };
  if (!Object.values(draft).some((text) => text.trim())) return undefined;
  const account = checkAccount(draft);
  const goal = parseVnd(draft.goal);
  if (goal !== undefined && (goal < 1000 || goal > 1_000_000_000_000))
    throw new Error('Mục tiêu cần từ 1.000đ trở lên.');
  return { ...account, goal_vnd: goal ?? null };
}
