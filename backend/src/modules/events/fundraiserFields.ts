import { z } from 'zod';

// Shared by the Express (Postgres) and hosted (Supabase) APIs.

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

export const fundraiserBody = z.object({
  bank_bin: z.string().regex(/^[0-9]{6}$/, 'Bank code has 6 digits.'),
  account_number: z
    .string()
    .transform((v) => v.replace(/\s+/g, '').toUpperCase())
    .pipe(z.string().regex(/^[0-9A-Z]{4,19}$/, 'Check the account number.')),
  account_name: z
    .string()
    .transform(plainAccountName)
    .pipe(z.string().min(2).max(70)),
  goal_vnd: z.number().int().min(1000).max(1_000_000_000_000).nullable().default(null),
});

export const donationBody = z.object({
  id: z.string().uuid().optional(),
  donor_name: z.string().trim().min(1).max(80),
  amount_vnd: z.number().int().min(1000).max(1_000_000_000),
  note: z.string().trim().max(300).default(''),
  // Made by the app so the QR shows it before the donation is recorded.
  transfer_code: z.string().regex(/^OCP[A-HJ-NP-Z2-9]{6}$/),
});
export const manualDonationBody = donationBody.omit({ id: true, transfer_code: true });

export const reviewBody = z.object({ status: z.enum(['pending', 'confirmed', 'rejected']) });

export const fundraiserColumns = 'event_id, bank_bin, account_number, account_name, goal_vnd, updated_at';
export const donationColumns =
  'id, event_id, donor_id, donor_name, amount_vnd, note, transfer_code, status, manual, created_at, reviewed_at';

/** The signed-in member's own donations across events, newest first. */
export const myDonationColumns =
  'd.id, d.event_id, e.title as event_title, e.location as event_location, d.amount_vnd, d.status, d.transfer_code, d.created_at';

export type Progress = { raised_vnd: number; pending_vnd: number; supporters: number };
export const noProgress: Progress = { raised_vnd: 0, pending_vnd: 0, supporters: 0 };

/** An event that takes donations, as GET /api/events/fundraisers lists it. */
export type OpenFundraiser = {
  event_id: string;
  title: string;
  category: string | null;
  cover_path: string | null;
  location: string;
  event_date: string;
  ended_at: string | null;
  organizer_name: string;
  goal_vnd: number | null;
} & Progress;

/** Upcoming events first, soonest first; then past or ended events, most recent first. */
export function orderFundraisers<T extends Pick<OpenFundraiser, 'event_id' | 'event_date' | 'ended_at'>>(
  rows: T[],
  now = Date.now(),
) {
  const upcoming = (r: T) => !r.ended_at && Date.parse(r.event_date) >= now;
  return [...rows].sort((a, b) => {
    const ua = upcoming(a);
    const ub = upcoming(b);
    if (ua !== ub) return ua ? -1 : 1;
    const order = Date.parse(a.event_date) - Date.parse(b.event_date);
    return (ua ? order : -order) || a.event_id.localeCompare(b.event_id);
  });
}
