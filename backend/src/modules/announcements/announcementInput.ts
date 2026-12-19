import { z } from 'zod';

// Same limits as public.admin_send_announcement, checked here first for a clear 400.
export const announcementInput = z.object({
  title: z.string().trim().min(1).max(60),
  body: z.string().trim().min(1).max(200),
  pinned: z.boolean().default(false),
  // 'recruit' is the volunteer recruiting notice (opens the volunteer pages in the inbox).
  kind: z.enum(['announcement', 'recruit']).default('announcement'),
});

export type AnnouncementInput = z.infer<typeof announcementInput>;

export type AnnouncementSend = { recipients: number; sent_at: string | null };
