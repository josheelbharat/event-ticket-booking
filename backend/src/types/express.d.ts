import type { AuthTokenPayload } from '../services/auth.service';

// Lets route handlers read req.user after the authenticate middleware has run.
declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export {};
