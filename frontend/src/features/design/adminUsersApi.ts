import { api, qs } from '../../lib/api';

// Admin user management (GET /api/admin/users, GET /api/admin/users/:id,
// POST /api/admin/users/:id/lock). The server checks the admin role, refuses locking the
// caller or another admin, and is the only place that reads auth.users.

export type AdminUserRoleFilter = 'all' | 'admin' | 'ctv' | 'member';
export type AdminUserStatusFilter = 'all' | 'active' | 'locked';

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

export const listAdminUsers = (
  filters: { q: string; role: AdminUserRoleFilter; status: AdminUserStatusFilter; offset: number },
  signal?: AbortSignal,
) =>
  api.get<AdminUserPage>(
    '/api/admin/users' +
      qs({
        q: filters.q.trim() || undefined,
        role: filters.role === 'all' ? undefined : filters.role,
        status: filters.status === 'all' ? undefined : filters.status,
        offset: filters.offset || undefined,
      }),
    signal,
  );

export const getAdminUser = (id: string, signal?: AbortSignal) =>
  api.get<AdminUserDetail>('/api/admin/users/' + encodeURIComponent(id), signal);

export const setAdminUserLock = (id: string, locked: boolean) =>
  api.post<{ id: string; locked: boolean }>('/api/admin/users/' + encodeURIComponent(id) + '/lock', { locked });
