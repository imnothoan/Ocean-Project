import { api, type ApiError } from '../../lib/api';

// Admin announcements (POST /api/admin/announcements). The server checks the admin
// role and writes the notifications; this app never inserts them itself.
export const ANNOUNCEMENT_TITLE_MAX = 60;
export const ANNOUNCEMENT_BODY_MAX = 200;

export type AnnouncementKind = 'announcement' | 'recruit';
export type AnnouncementDraft = { title: string; body: string; pinned: boolean; kind: AnnouncementKind };
export type AnnouncementSend = { recipients: number; sent_at: string | null };
// Stored in English: tr() and notificationBody() already translate both for every recipient,
// like the existing recruiting notice.
export const RECRUIT_TEMPLATE = {
  title: 'OceanRescue is recruiting!',
  body: 'Join our journey to protect the ocean and make a difference.',
  pinned: true,
  kind: 'recruit',
} as const satisfies AnnouncementDraft;

export const sendAnnouncement = (draft: AnnouncementDraft) =>
  api.post<AnnouncementSend>('/api/admin/announcements', {
    title: draft.title.trim(),
    body: draft.body.trim(),
    pinned: draft.pinned,
    kind: draft.kind,
  });

/**
 * The hosted API answers 404 PGRST202 while the 20261219000000_admin_announcements migration
 * has not been applied to the Supabase project (the SQL functions do not exist yet).
 */
export function notSetUp(error?: Pick<ApiError, 'status' | 'code'> | null) {
  return !!error && (error.code === 'PGRST202' || error.status === 404);
}
