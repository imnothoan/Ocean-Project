// Three roles: 'admin', 'ctv' (volunteer organizer) and a plain user (no role).
// The role lives in the account's app_metadata.role, which only the server can set.
type RoleUser = { app_metadata?: { role?: string } } | null | undefined;

export const roleOf = (user: RoleUser) => user?.app_metadata?.role;
export const isAdmin = (user: RoleUser) => roleOf(user) === 'admin';
// Admins can also run events; plain users cannot.
export const isOrganizer = (user: RoleUser) => roleOf(user) === 'ctv' || roleOf(user) === 'admin';

// Event creation and management screens that only organizers may open.
export const organizerScreens = new Set([
  '564:290',
  '564:500',
  '258:1226',
  '258:1279',
  '708:684',
  '700:264',
  '258:1389',
  '564:441',
  '1356:347',
  '1356:310',
  'event-donations',
]);
