import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../modules/auth/tokens.js';
import { HttpError } from './errors.js';

function bearer(header: string | undefined) {
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

/** Attach req.user when a valid access token is sent; guests continue without one. */
export const readUser: RequestHandler = (req, _res, next) => {
  const token = bearer(req.headers.authorization);
  if (token) {
    const user = verifyAccessToken(token);
    if (!user) return next(new HttpError(401, 'Your session has expired. Please sign in again.', 'session_expired'));
    req.user = user;
  }
  next();
};

export const requireUser: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'You must be signed in.', 'not_signed_in'));
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Administrator role required.', 'forbidden'));
  next();
};

/** Event organizers are volunteers (ctv) or administrators; plain members can only join events. */
export const requireOrganizer: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'ctv' && req.user?.role !== 'admin')
    return next(new HttpError(403, 'Volunteer organizer role required.', 'forbidden'));
  next();
};
