import { tr } from '../../i18n/messages';
import type { AdminUserRoleFilter, AdminUserRow, AdminUserStatusFilter } from './adminUsersApi';

// Display helpers of the admin user screens, kept apart from the API client so tests can load them.

/** First letter of the name (or email) for the letter avatar. No photos on these screens. */
export function initialOf(user: Pick<AdminUserRow, 'display_name' | 'email'>) {
  const first = Array.from(user.display_name?.trim() || user.email?.trim() || '')[0];
  return first ? first.toLocaleUpperCase() : '?';
}

/** app_metadata.role: 'admin', 'ctv' (volunteer organizer); anything else is a regular member. */
export function roleLabel(role: string | null | undefined) {
  if (role === 'admin') return tr('Admin');
  if (role === 'ctv') return tr('CTV');
  return tr('Member');
}

export const nameOf = (user: Pick<AdminUserRow, 'display_name' | 'email'>) =>
  user.display_name?.trim() || user.email || tr('Unnamed user');

export type RoleTone = 'admin' | 'ctv' | 'member';

/** Colour group of the letter avatar, by the same rule as roleLabel. */
export const roleTone = (role: string | null | undefined): RoleTone =>
  role === 'admin' ? 'admin' : role === 'ctv' ? 'ctv' : 'member';

/**
 * Row title: the profile name, else the part of the email before "@". fromEmail tells the
 * caller the title already came from the email, so the email is not repeated under it.
 */
export function displayTitle(user: Pick<AdminUserRow, 'display_name' | 'email'>) {
  const name = user.display_name?.trim();
  if (name) return { title: name, fromEmail: false };
  const email = user.email?.trim();
  const local = email ? email.split('@')[0] || email : '';
  if (local) return { title: local, fromEmail: true };
  return { title: tr('Unnamed user'), fromEmail: false };
}

/** The single filter chip row of the users screen. */
export type UserFilter = 'all' | 'admin' | 'ctv' | 'member' | 'locked';

/** Maps a chip to the existing list parameters: a role chip lists every status, "locked" every role. */
export function filterParams(filter: UserFilter): { role: AdminUserRoleFilter; status: AdminUserStatusFilter } {
  if (filter === 'locked') return { role: 'all', status: 'locked' };
  return { role: filter, status: 'all' };
}
