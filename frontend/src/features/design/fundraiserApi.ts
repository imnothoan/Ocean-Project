import { api } from '../../lib/api';
import type { BankAccount, EventDonation, Fundraiser, FundraiserProgress } from './vietqr';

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
