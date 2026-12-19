import { z } from 'zod';

// Shared by the SQL and hosted routes. Same limits as public.admin_list_users, checked here
// first for a clear 400. The search text is escaped for ilike inside SQL (private.like_literal),
// once, so it is sent as typed.
export const ADMIN_USERS_PAGE = 20;

export const adminUserList = z.object({
  q: z.string().trim().max(100).default(''),
  role: z.enum(['all', 'admin', 'ctv', 'member']).default('all'),
  status: z.enum(['all', 'active', 'locked']).default('all'),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const adminUserId = z.uuid();

export const adminUserLock = z.object({ locked: z.boolean() });

export type AdminUserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: string | null;
  created_at: string;
  locked: boolean;
};

export type AdminUserPage = { users: AdminUserRow[]; next_offset: number | null };

export type AdminUserDetail = AdminUserRow & {
  last_sign_in_at: string | null;
  reports_resolved: number;
  reports_rejected: number;
  application_status: 'pending' | 'approved' | 'rejected' | null;
  events_registered: number;
};

/** The SQL function returns one row past the page; that extra row only says another page exists. */
export function toPage(rows: AdminUserRow[], offset: number): AdminUserPage {
  const more = rows.length > ADMIN_USERS_PAGE;
  return { users: rows.slice(0, ADMIN_USERS_PAGE), next_offset: more ? offset + ADMIN_USERS_PAGE : null };
}

export const listArgs = (input: z.infer<typeof adminUserList>) => ({
  q: input.q,
  role_filter: input.role,
  status_filter: input.status,
  page_offset: input.offset,
  page_size: ADMIN_USERS_PAGE,
});
