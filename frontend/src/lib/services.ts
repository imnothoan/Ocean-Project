// Data helpers shared by the screens. Every call goes to the Ocean Project Express API (../../backend).
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { storage } from './storage';
import { api, auth } from './api';
import { type ReportDraft } from '../features/reports/reportValidation';
import { submitReport, type ReportSubmissionDeps } from '../features/reports/reportSubmission';

export type ReportCategory = 'pollution' | 'animal' | 'recycle';

export type OceanReport = {
  share_map_pin?: boolean;
  id: string;
  owner_id: string;
  category: ReportCategory;
  title: string;
  location: string;
  details?: Record<string, string>;
  report_evidence?: { storage_path: string; created_at: string }[];
  report_followups?: { note: string; evidence_path: string | null; created_at: string }[];
  report_status_history?: Pick<ReportStatusHistory, 'status' | 'created_at' | 'note'>[];
  status: 'submitted' | 'reviewing' | 'resolved' | 'rejected';
  created_at: string;
};

export type OceanEvent = {
  pledge_campaign_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  difficulty?: string | null;
  owner_id?: string | null;
  category?: string;
  duration_minutes?: number | null;
  preparation?: string[];
  safety?: string;
  cover_path?: string | null;
  ended_at?: string | null;
  id: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
  capacity: number;
};

export type ImpactMetric = {
  metric_date: string;
  total_kg: number;
  plastic_kg: number;
  organic_kg: number;
  other_kg: number;
};

export type ReportStatusHistory = {
  id: string;
  report_id: string;
  status: OceanReport['status'];
  note: string;
  created_at: string;
  actor_id: string | null;
};

export type OceanNotification = {
  id: string;
  title: string;
  body: string;
  report_id: string | null;
  read_at: string | null;
  created_at: string;
  user_id: string;
};

export type CommunityPost = {
  id: string;
  author_id: string;
  body: string;
  topic: string;
  created_at: string;
};

export type EventMessage = {
  id: string;
  event_id: string;
  user_id: string;
  body: string;
  created_at: string;
  edited_at?: string | null;
  deleted_at?: string | null;
};

export type EventRecap = {
  participant_count?: number | null;
  restored_area_m2?: number | null;
  total_kg?: number | null;
  recyclable_kg?: number | null;
  photo_path?: string | null;
  photo_paths?: string[] | null;
  id: string;
  event_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export async function createCommunityPost(body: string, topic: string) {
  return api.post<CommunityPost>('/api/community/posts', { body, topic });
}

export async function loadCommunityPosts() {
  return api.get<CommunityPost[]>('/api/community/posts');
}

export async function createReport(report: Pick<OceanReport, 'category' | 'title' | 'location'>) {
  return api.post<OceanReport>('/api/reports', report);
}

export async function updateOwnReport(
  reportId: string,
  input: Pick<OceanReport, 'title' | 'location' | 'details'>,
) {
  return api.patch<OceanReport>(`/api/reports/${reportId}`, input);
}

export async function loadReports() {
  return api.get<OceanReport[]>('/api/reports');
}

export async function loadEvents() {
  return api.get<OceanEvent[]>('/api/events');
}

export async function loadImpactMetrics() {
  return api.get<ImpactMetric[]>('/api/impact/waste-by-day');
}

export async function loadReportStatusHistory(reportId: string) {
  return api.get<ReportStatusHistory[]>(`/api/reports/${reportId}/history`);
}

export async function loadNotifications() {
  return api.get<OceanNotification[]>('/api/notifications');
}

export async function submitReportWithEvidence(draft: ReportDraft) {
  const { data: userData, error: userError } = await auth.getUser();
  const deps: ReportSubmissionDeps = {
    getUser: async () => ({ user: userData.user ? { id: userData.user.id } : null, error: userError }),
    createReport: async (record) => api.post('/api/reports', record),
    readEvidence: async (uri, mime) => {
      try {
        const file = Platform.OS === 'web' ? null : new File(uri);
        const response = file ? null : await fetch(uri);
        if (response && !response.ok) throw new Error('Không đọc được ảnh.');
        const bytes = file ? await file.arrayBuffer() : await response!.arrayBuffer();
        const type = mime || file?.type || response?.headers.get('content-type') || 'image/jpeg';
        return { blob: { payload: bytes, type, size: bytes.byteLength }, error: null };
      } catch (error) {
        return {
          blob: { type: '', size: 0 },
          error: error instanceof Error ? error : new Error('Không đọc được ảnh.'),
        };
      }
    },
    uploadEvidence: async (path, image) => {
      if (!image.payload) return new Error('Thiếu dữ liệu ảnh.');
      return (
        await storage
          .from('report-evidence')
          .upload(path, image.payload, { contentType: image.type, upsert: false })
      ).error;
    },
    saveEvidence: async ({ report_id, ...record }) =>
      (await api.post(`/api/reports/${report_id}/evidence`, record)).error,
    removeEvidence: async (path) => {
      const { error } = await storage.from('report-evidence').remove([path]);
      if (error) throw error;
    },
    deleteReport: async (id) => {
      const { error } = await api.delete(`/api/reports/${id}`);
      if (error) throw error;
    },
    createId: randomUUID,
  };
  return submitReport(draft, deps);
}

export async function markNotificationRead(notificationId: string) {
  return api.post<OceanNotification>(`/api/notifications/${notificationId}/read`);
}

export async function registerForEvent(
  eventId: string,
  participantName: string,
  participantEmail: string,
) {
  return api.post(`/api/events/${eventId}/registrations`, {
    participant_name: participantName,
    participant_email: participantEmail,
  });
}

export async function createEvent(input: Omit<OceanEvent, 'id' | 'owner_id' | 'ended_at'>) {
  return api.post<OceanEvent>('/api/events', input);
}

export async function updateEvent(eventId: string, input: Partial<Omit<OceanEvent, 'id' | 'owner_id'>>) {
  return api.patch<OceanEvent>(`/api/events/${eventId}`, input);
}

export async function deleteEvent(eventId: string) {
  return api.delete<unknown>(`/api/events/${eventId}`);
}

export async function recordEventCheckIn(eventId: string, code: string) {
  return api.post(`/api/events/${eventId}/checkin`, { code: code.trim() });
}

export async function submitEventFeedback(
  eventId: string,
  rating: number,
  thoughts: string,
  enjoyed: string,
  joinAgain: string,
) {
  return api.put(`/api/events/${eventId}/feedback`, { rating, thoughts, enjoyed, join_again: joinAgain });
}

export async function loadEventMessages(eventId: string) {
  return api.get<EventMessage[]>(`/api/events/${eventId}/messages`);
}

export async function loadEventParticipants(eventId: string) {
  return api.get<Array<{ id: string; participant_name: string; participant_email: string; status: string }>>(
    `/api/events/${eventId}/participants`,
  );
}

export async function moderateEventParticipant(registrationId: string, status: 'approved' | 'rejected') {
  return api.patch(`/api/events/registrations/${registrationId}`, { status });
}

export async function sendEventMessage(eventId: string, body: string) {
  return api.post<EventMessage>(`/api/events/${eventId}/messages`, { body });
}

export async function editEventMessage(eventId: string, messageId: string, body: string) {
  return api.patch<EventMessage>(`/api/events/${eventId}/messages/${messageId}`, { body });
}

export async function removeEventMessage(eventId: string, messageId: string) {
  return api.delete<EventMessage>(`/api/events/${eventId}/messages/${messageId}`);
}

export async function loadParticipantCounts() {
  return api.get<Array<{ event_id: string; participants: number }>>('/api/events/participant-counts');
}

export async function createEventRecap(
  eventId: string,
  body: string,
  extra: Pick<EventRecap, 'total_kg' | 'recyclable_kg' | 'participant_count' | 'restored_area_m2' | 'photo_path' | 'photo_paths'> = {},
) {
  return api.post<EventRecap>(`/api/events/${eventId}/recaps`, { body, ...extra });
}

export async function loadEventRecaps(eventId: string) {
  return api.get<EventRecap[]>(`/api/events/${eventId}/recaps`);
}

export type SavedPledge = {
  id: string;
  amount: number;
  campaign: string;
  campaign_id: string | null;
  donor_name: string;
  note: string;
  status: string;
  created_at: string;
};

/** Records a private pledge. requestId makes a retried request return the first pledge. */
export async function createDonation(
  donorName: string,
  amount: number,
  campaign: string,
  note = '',
  requestId?: string,
  campaignId?: string,
) {
  return api.post<SavedPledge>('/api/donations/pledges', {
    ...(requestId ? { id: requestId } : {}),
    ...(campaignId ? { campaign_id: campaignId } : {}),
    donor_name: donorName,
    amount,
    campaign,
    note,
  });
}
