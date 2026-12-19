import { describe, expect, it } from 'vitest';
import { formatUsd, formatVnd, fundraisingEvents, fundTotals, mapLimit } from '../src/features/design/financeStats';

describe('money', () => {
  it('formats VND with dots and a spaced ₫', () => {
    expect(formatVnd(1234567)).toBe('1.234.567 ₫');
    expect(formatVnd(0)).toBe('0 ₫');
    expect(formatVnd(999.6)).toBe('1.000 ₫');
  });

  it('formats USD with commas and no cents', () => {
    expect(formatUsd(1234)).toBe('$1,234');
    expect(formatUsd(0)).toBe('$0');
    expect(formatUsd(1234567.4)).toBe('$1,234,567');
  });
});

describe('fundraisingEvents', () => {
  it('drops examples and sorts newest first', () => {
    const events = [
      { id: 'a', event_date: '2026-12-01T00:00:00Z' },
      { id: 'b', event_date: '2026-12-25T00:00:00Z' },
      { id: 'c', event_date: '2026-12-30T00:00:00Z', is_example: true },
      { id: 'd', event_date: '2026-12-10T00:00:00Z', is_example: false },
    ];
    expect(fundraisingEvents(events).map((e) => e.id)).toEqual(['b', 'd', 'a']);
  });
});

describe('fundTotals', () => {
  it('adds raised, pending and supporters across events', () => {
    expect(
      fundTotals([
        { progress: { raised_vnd: 1_234_567, pending_vnd: 200_000, supporters: 7 } },
        { progress: { raised_vnd: 300_000, pending_vnd: 0, supporters: 1 } },
      ]),
    ).toEqual({ raised: 1_534_567, pending: 200_000, supporters: 8 });
  });

  it('is zero for no events and ignores missing numbers', () => {
    expect(fundTotals([])).toEqual({ raised: 0, pending: 0, supporters: 0 });
    expect(
      fundTotals([{ progress: { raised_vnd: Number.NaN, pending_vnd: 5, supporters: undefined as unknown as number } }]),
    ).toEqual({ raised: 0, pending: 5, supporters: 0 });
  });
});

describe('mapLimit', () => {
  it('never runs more than the limit at once and keeps order', async () => {
    let running = 0;
    let peak = 0;
    const results = await mapLimit([...Array(12).keys()], 5, async (n) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      running -= 1;
      return n * 2;
    });
    expect(peak).toBe(5);
    expect(results.map((r) => (r.status === 'fulfilled' ? r.value : null))).toEqual([...Array(12).keys()].map((n) => n * 2));
  });

  it('one failure does not stop the others', async () => {
    const results = await mapLimit([1, 2, 3], 5, async (n) => {
      if (n === 2) throw new Error('boom');
      return n;
    });
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
  });

  it('handles an empty list', async () => {
    expect(await mapLimit([], 5, async () => 1)).toEqual([]);
  });
});
