import { api } from '../../lib/api';
import type { BankAccount, EventDonation, Fundraiser, FundraiserProgress } from './vietqr';

/** An event that takes donations (GET /api/events/fundraisers), upcoming first. */
export type OpenFundraiser = FundraiserProgress & {
  event_id: string;
  title: string;
  category: string | null;
  cover_path: string | null;
  location: string;
  event_date: string;
  ended_at: string | null;
  organizer_name: string;
  goal_vnd: number | null;
};

export const loadOpenFundraisers = () => api.get<OpenFundraiser[]>('/api/events/fundraisers');

export type FundraiserState = { fundraiser: Fundraiser | null; progress: FundraiserProgress };

export const loadFundraiser = (eventId: string) =>
  api.get<FundraiserState>(`/api/events/${eventId}/fundraiser`);

export const saveFundraiser = (eventId: string, account: BankAccount & { goal_vnd: number | null }) =>
  api.put<Fundraiser>(`/api/events/${eventId}/fundraiser`, account);

export const removeFundraiser = (eventId: string) => api.delete(`/api/events/${eventId}/fundraiser`);

export const loadDonations = (eventId: string) => api.get<EventDonation[]>(`/api/events/${eventId}/donations`);

export const recordDonation = (
  eventId: string,
  donation: { id: string; donor_name: string; amount_vnd: number; note: string; transfer_code: string },
) => api.post<EventDonation>(`/api/events/${eventId}/donations`, donation);

export const recordCashDonation = (eventId: string, donation: { donor_name: string; amount_vnd: number; note: string }) =>
  api.post<EventDonation>(`/api/events/${eventId}/donations/manual`, donation);

export const reviewDonation = (id: string, status: EventDonation['status']) =>
  api.patch<EventDonation>(`/api/events/donations/${id}`, { status });
