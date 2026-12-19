import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool, query } from '../../db/pool.js';
import { HttpError } from '../../middleware/errors.js';
import {
  REFRESH_TTL_DAYS,
  newOpaqueToken,
  sha256,
  signAccessToken,
  type AuthUser,
} from './tokens.js';

type UserRow = { id: string; email: string; encrypted_password: string | null; raw_app_meta_data: { role?: string }; created_at: string };

function toAuthUser(row: UserRow): AuthUser {
  return { id: row.id, email: row.email, role: row.raw_app_meta_data?.role ?? null };
}

/** The session shape the app stores: close to what Supabase returned, so screens keep working. */
export function publicUser(row: UserRow) {
  return {
    id: row.id,
    email: row.email,
    created_at: row.created_at,
    app_metadata: row.raw_app_meta_data?.role ? { role: row.raw_app_meta_data.role } : {},
  };
}

async function issueSession(row: UserRow) {
  const access = signAccessToken(toAuthUser(row));
  const refresh = newOpaqueToken();
  await query(
    `insert into auth.refresh_tokens (user_id, token_hash, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [row.id, sha256(refresh), REFRESH_TTL_DAYS],
  );
  return {
    access_token: access.token,
    token_type: 'bearer',
    expires_in: access.expiresIn,
    expires_at: Math.floor(Date.now() / 1000) + access.expiresIn,
    refresh_token: refresh,
    user: publicUser(row),
  };
}

const userColumns = 'id, email, encrypted_password, raw_app_meta_data, created_at';

/** An administrator locked the account (admin_set_user_lock sets banned_until). Same code as Supabase Auth. */
async function refuseLocked(id: string, status: number) {
  const { rows } = await query<{ locked: boolean }>(
    'select coalesce(banned_until > now(), false) as locked from auth.users where id = $1',
    [id],
  );
  if (rows[0]?.locked) throw new HttpError(status, 'User is banned', 'user_banned');
}

export async function signUp(email: string, password: string) {
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query<UserRow>(
    `insert into auth.users (email, encrypted_password) values ($1, $2)
     on conflict (email) do nothing returning ${userColumns}`,
    [email, hash],
  );
  if (!rows[0]) throw new HttpError(409, 'An account with this email already exists.', 'user_already_exists');
  return issueSession(rows[0]);
}

export async function signIn(email: string, password: string) {
  const { rows } = await query<UserRow>(`select ${userColumns} from auth.users where email = $1`, [email]);
  const row = rows[0];
  const valid = row?.encrypted_password ? await bcrypt.compare(password, row.encrypted_password) : false;
  if (!row || !valid) throw new HttpError(400, 'Invalid login credentials', 'invalid_credentials');
  await refuseLocked(row.id, 400);
  await query('update auth.users set last_sign_in_at = now() where id = $1', [row.id]);
  return issueSession(row);
}

/** Exchange a refresh token for a new session; the old token stops working. */
export async function refresh(token: string) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows } = await client.query<{ user_id: string }>(
      `update auth.refresh_tokens set revoked_at = now()
       where token_hash = $1 and revoked_at is null and expires_at > now() returning user_id`,
      [sha256(token)],
    );
    await client.query('commit');
    if (!rows[0]) throw new HttpError(401, 'Invalid Refresh Token', 'refresh_token_not_found');
    await refuseLocked(rows[0].user_id, 401);
    const user = await query<UserRow>(`select ${userColumns} from auth.users where id = $1`, [rows[0].user_id]);
    if (!user.rows[0]) throw new HttpError(401, 'User not found', 'user_not_found');
    return issueSession(user.rows[0]);
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function signOut(token: string | undefined) {
  if (token) await query('update auth.refresh_tokens set revoked_at = now() where token_hash = $1', [sha256(token)]);
}

export async function getUser(id: string) {
  const { rows } = await query<UserRow>(`select ${userColumns} from auth.users where id = $1`, [id]);
  if (!rows[0]) throw new HttpError(401, 'User not found', 'user_not_found');
  return publicUser(rows[0]);
}

/**
 * "Forgot password": create a six digit code. No mail server is configured
 * for the class project, so the code is printed in the server console.
 * The answer is the same whether or not the address has an account.
 */
export async function requestPasswordReset(email: string, log = console.log) {
  const { rows } = await query<{ id: string }>('select id from auth.users where email = $1', [email]);
  if (!rows[0]) return;
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await query(
    `insert into auth.password_resets (user_id, code_hash, expires_at) values ($1, $2, now() + interval '15 minutes')`,
    [rows[0].id, sha256(code)],
  );
  log(`[password reset] ${email}: ${code} (valid for 15 minutes)`);
  return code;
}

/** Check the emailed code and hand back a short-lived token that may only change the password. */
export async function verifyPasswordReset(email: string, code: string) {
  const { rows } = await query<UserRow>(
    `update auth.password_resets r set used_at = now()
     from auth.users u
     where u.email = $1 and r.user_id = u.id and r.code_hash = $2 and r.used_at is null and r.expires_at > now()
     returning u.id, u.email, u.encrypted_password, u.raw_app_meta_data, u.created_at`,
    [email, sha256(code)],
  );
  if (!rows[0]) throw new HttpError(403, 'Token has expired or is invalid', 'otp_expired');
  const recovery = signAccessToken(toAuthUser(rows[0]), 'recovery');
  return { recovery_token: recovery.token, expires_in: recovery.expiresIn, user: publicUser(rows[0]) };
}

export async function changePassword(userId: string, password: string) {
  const hash = await bcrypt.hash(password, 10);
  await query('update auth.users set encrypted_password = $2, updated_at = now() where id = $1', [userId, hash]);
  // Signing out every device after a password change.
  await query('update auth.refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);
}
