// Pure figures for the Fund & Transparency admin screen (292:4283). No React, no requests:
// the screen fetches, these functions count. Only totals leave here, never names or accounts.
import type { OceanEvent } from '../../lib/services';
import type { FundraiserProgress } from './vietqr';

/** "1.234.567 ₫". Amounts are shown as stored: no conversion between currencies. */
export function formatVnd(amount: number) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(amount)) + ' ₫';
}

/** "$1,234". */
export function formatUsd(amount: number) {
  return '$' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(amount));
}

/** Events to ask for a fundraiser: real events (not seeded examples), newest first. */
export function fundraisingEvents<T extends Pick<OceanEvent, 'id' | 'event_date'> & { is_example?: boolean | null }>(
  events: readonly T[],
) {
  return events
    .filter((e) => e.is_example !== true)
    .sort((a, b) => Date.parse(b.event_date) - Date.parse(a.event_date));
}

/**
 * Sum of every event fundraiser's progress. Supporters are added per event, so someone who
 * gave to two events counts twice: the API returns counts only, never who gave.
 */
export function fundTotals(rows: readonly { progress: FundraiserProgress }[]) {
  const add = (n: number) => (Number.isFinite(Number(n)) ? Number(n) : 0);
  return rows.reduce(
    (sum, { progress }) => ({
      raised: sum.raised + add(progress.raised_vnd),
      pending: sum.pending + add(progress.pending_vnd),
      supporters: sum.supporters + add(progress.supporters),
    }),
    { raised: 0, pending: 0, supporters: 0 },
  );
}

/**
 * Runs fn over items with at most `limit` calls in flight. Each result is kept in order as
 * settled, so one failure never cancels the others.
 */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = { status: 'fulfilled', value: await fn(items[index]) };
      } catch (reason) {
        results[index] = { status: 'rejected', reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}
