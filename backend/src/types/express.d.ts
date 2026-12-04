import type { AuthUser } from '../modules/auth/tokens.js';

declare global {
  namespace Express {
    interface Request {
      /** The member who sent the request, from a valid access token. */
      user?: AuthUser;
    }
  }
}

export {};
