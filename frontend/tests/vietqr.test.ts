import { describe, expect, it } from 'vitest';
import {
  checkAccount,
  crc16,
  fundraiserDraft,
  maskAccount,
  newTransferCode,
  parseVnd,
  percent,
  plainAccountName,
  vietQrPayload,
} from '../src/features/design/vietqr';

// Reads an EMVCo payload back into { id: value } so the test checks fields, not one long string.
function fields(text: string) {
  const out: Record<string, string> = {};
  for (let i = 0; i < text.length; ) {
    const id = text.slice(i, i + 2);
    const size = Number(text.slice(i + 2, i + 4));
    out[id] = text.slice(i + 4, i + 4 + size);
    i += 4 + size;
  }
  return out;
}

describe('VietQR transfer codes', () => {
  it('uses CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('encodes the bank, account, amount and description, closed by a valid checksum', () => {
    const payload = vietQrPayload({ bin: '970422', account: '0312345344', amount: 200000, description: 'OCPK7Q2XM' });
    const top = fields(payload);
    expect(top['00']).toBe('01');
    expect(top['01']).toBe('12');
    expect(top['53']).toBe('704');
    expect(top['54']).toBe('200000');
    expect(top['58']).toBe('VN');
    expect(fields(top['62'])['08']).toBe('OCPK7Q2XM');
    const merchant = fields(top['38']);
    expect(merchant['00']).toBe('A000000727');
    expect(merchant['02']).toBe('QRIBFTTA');
    expect(fields(merchant['01'])).toEqual({ '00': '970422', '01': '0312345344' });
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });

  it('makes a reusable code when no amount is given', () => {
    const top = fields(vietQrPayload({ bin: '970436', account: '1234567890' }));
    expect(top['01']).toBe('11');
    expect(top['54']).toBeUndefined();
    expect(top['62']).toBeUndefined();
  });

  it('writes the holder name as banks print it and masks the account like the design', () => {
    expect(plainAccountName('  Trịnh Xuân Hòa ')).toBe('TRINH XUAN HOA');
    expect(plainAccountName('Đặng thị Ánh-Nguyệt')).toBe('DANG THI ANH NGUYET');
    expect(maskAccount('0312345344')).toBe('03*****344');
  });

  it('checks the account before an event can publish it', () => {
    expect(checkAccount({ bank_bin: '970422', account_number: '0312 345 344', account_name: 'trinh xuan hoa' })).toEqual({
      bank_bin: '970422',
      account_number: '0312345344',
      account_name: 'TRINH XUAN HOA',
    });
    expect(() => checkAccount({ bank_bin: '9704', account_number: '0312345344', account_name: 'A B' })).toThrow();
    expect(() => checkAccount({ bank_bin: '970422', account_number: '12', account_name: 'A B' })).toThrow();
    expect(() => checkAccount({ bank_bin: '970422', account_number: '0312345344', account_name: ' ' })).toThrow();
  });

  it('treats a blank form as no fundraiser and reads the optional goal', () => {
    expect(fundraiserDraft({}, 'fund')).toBeUndefined();
    expect(fundraiserDraft({ fundBank: '', fundAccount: ' ', fundName: '', fundGoal: '' }, 'fund')).toBeUndefined();
    expect(() => fundraiserDraft({ fundAccount: '0312345344' }, 'fund')).toThrow();
    expect(
      fundraiserDraft(
        { fundBank: '970422', fundAccount: '0312345344', fundName: 'Trinh Xuan Hoa', fundGoal: '5.000.000' },
        'fund',
      ),
    ).toEqual({ bank_bin: '970422', account_number: '0312345344', account_name: 'TRINH XUAN HOA', goal_vnd: 5000000 });
  });

  it('reads đồng amounts and the share of the goal from confirmed money only', () => {
    expect(parseVnd('1.500.000')).toBe(1500000);
    expect(parseVnd('')).toBeUndefined();
    expect(() => parseVnd('12a')).toThrow();
    expect(percent({ raised_vnd: 250000, pending_vnd: 900000, supporters: 2 }, 1000000)).toBe(25);
    expect(percent({ raised_vnd: 2000000, pending_vnd: 0, supporters: 3 }, 1000000)).toBe(100);
    expect(percent({ raised_vnd: 1, pending_vnd: 0, supporters: 1 }, null)).toBeNull();
  });

  it('makes transfer codes the database accepts', () => {
    for (let i = 0; i < 200; i++) expect(newTransferCode()).toMatch(/^OCP[A-HJ-NP-Z2-9]{6}$/);
    expect(newTransferCode(() => 0.999999)).toBe('OCP999999');
  });
});
