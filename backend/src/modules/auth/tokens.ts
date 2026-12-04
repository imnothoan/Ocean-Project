import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';

export const ACCESS_TTL_SECONDS = 60 * 60; // 1 hour
export const REFRESH_TTL_DAYS = 30;
export const RECOVERY_TTL_SECONDS = 10 * 60;

export type AuthUser = { id: string; email: string; role: string | null };

type AccessClaims = { sub: string; email: string; app_role: string | null; purpose: 'access' | 'recovery' };

export function signAccessToken(user: AuthUser, purpose: AccessClaims['purpose'] = 'access') {
  const claims: AccessClaims = { sub: user.id, email: user.email, app_role: user.role, purpose };
  const ttl = purpose === 'access' ? ACCESS_TTL_SECONDS : RECOVERY_TTL_SECONDS;
  return { token: jwt.sign(claims, env.JWT_SECRET, { expiresIn: ttl }), expiresIn: ttl };
}

export function verifyAccessToken(token: string, purpose: AccessClaims['purpose'] = 'access'): AuthUser | null {
  try {
    const claims = jwt.verify(token, env.JWT_SECRET) as AccessClaims;
    if (claims.purpose !== purpose) return null;
    return { id: claims.sub, email: claims.email, role: claims.app_role };
  } catch {
    return null;
  }
}

export function newOpaqueToken() {
  return randomBytes(32).toString('base64url');
}

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
