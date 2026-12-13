import { RequestHandler } from 'express';
import { verifyToken } from '../services/auth.service';
import { AppError } from '../utils/AppError';

const BEARER_PREFIX = 'Bearer ';

/** Requires a valid "Authorization: Bearer <token>" header and sets req.user. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith(BEARER_PREFIX)) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  try {
    req.user = verifyToken(header.slice(BEARER_PREFIX.length));
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
};

/** Must run after authenticate. Only lets admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    next(new AppError(403, 'Admin access required'));
    return;
  }
  next();
};
