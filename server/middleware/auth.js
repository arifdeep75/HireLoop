
import { fromNodeHeaders } from 'better-auth/node';

import { auth } from '../auth.js';

export async function getSessionFromRequest(req) {
  return auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
}

export async function requireAuth(req, res, next) {
  try {
    const session = await getSessionFromRequest(req);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    req.auth = session;
    req.user = session.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }

    return next();
  };
}
