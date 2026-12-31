const crypto = require('crypto');
const env = require('../config/env');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const { verifyAuthToken } = require('../utils/generateToken');

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.[env.cookieName];

    if (!token) {
      return next(new ApiError(401, 'Authentication required'));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Authentication token expired'));
      }
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    const userQuery = User.findById(decoded.sub).select('-passwordHash');
    const user =
      typeof userQuery.populate === 'function'
        ? await userQuery.populate('currentTeamId', 'name')
        : await userQuery;
    if (!user) {
      return next(new ApiError(401, 'Authenticated user no longer exists'));
    }

    if (!user.isActive) {
      return next(new ApiError(403, 'Account is deactivated'));
    }

    // Attach fresh DB user; never trust client-supplied role, ownerId, or teamId
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

const csrfProtect = (req, res, next) => {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  // Validate Origin/Referer when present on browser requests
  const origin = req.headers.origin;
  if (origin && origin !== env.clientUrl) {
    return next(new ApiError(403, 'CSRF validation failed: origin mismatch'));
  }

  const cookieToken = req.cookies?.csrf_token;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    return next(new ApiError(403, 'CSRF token missing'));
  }

  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return next(new ApiError(403, 'CSRF token invalid'));
  }

  return next();
};

module.exports = {
  authenticate,
  csrfProtect,
};
