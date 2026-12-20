import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function protect(req, _res, next) {
  const token = extractToken(req);

  if (!token) {
    return next(new AppError('Authentication required. Please sign in to continue.', 401));
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    return next(new AppError('Invalid or expired session. Please sign in again.', 401));
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    return next(new AppError('The account associated with this session no longer exists.', 401));
  }

  req.user = user;
  return next();
}

export async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid tokens on public routes
  }

  return next();
}

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Access denied. You do not have permission to perform this action.', 403)
      );
    }

    return next();
  };
}
