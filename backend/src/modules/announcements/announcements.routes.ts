import { Router } from 'express';
import { forRequest, rpc } from '../../db/request.js';
import { requireAdmin, requireUser } from '../../middleware/auth.js';
import { announcementInput, type AnnouncementSend } from './announcementInput.js';

// Admin announcements. The SQL functions check the admin role again and do the insert,
// so the member's own row level security never has to allow writing others' notifications.
export const announcementRoutes = Router();

announcementRoutes.post('/', requireUser, requireAdmin, async (req, res) => {
  const input = announcementInput.parse(req.body ?? {});
  const [row] = await forRequest(req, db =>
    rpc<{ recipients: number; sent_at: string | null }>(db, 'admin_send_announcement', input),
  );
  const result: AnnouncementSend = { recipients: row?.recipients ?? 0, sent_at: row?.sent_at ?? null };
  res.json(result);
});
