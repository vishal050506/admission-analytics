const ApiError = require('../utils/ApiError');

/**
 * Restricts route access to specific user roles.
 * Always evaluates against req.user.role loaded from the database.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, 'You do not have permission to perform this action')
    );
  }

  return next();
};

/**
 * Derives a MongoDB filter scope strictly from the authenticated user.
 * Never trusts ownerId or teamId from client request params/body/query.
 */
const buildDataScope = (
  user,
  { ownerField = 'ownerId', teamField = 'boardTeamId' } = {}
) => {
  if (!user) {
    throw new ApiError(401, 'Authentication required');
  }

  if (user.role === 'admin') {
    return {};
  }

  if (user.role === 'manager') {
    if (!user.currentTeamId) {
      return { _id: null };
    }
    return { [teamField]: user.currentTeamId };
  }

  if (user.role === 'counsellor') {
    return { [ownerField]: user._id };
  }

  return { _id: null };
};

/**
 * Verifies whether the authenticated user can access a specific record.
 */
const canAccessRecord = (
  user,
  record,
  { ownerField = 'ownerId', teamField = 'boardTeamId' } = {}
) => {
  if (!user || !record) return false;
  if (user.role === 'admin') return true;

  if (user.role === 'manager') {
    const recordTeamId = record[teamField]?.toString();
    const userTeamId = user.currentTeamId?.toString();
    return Boolean(userTeamId && recordTeamId && recordTeamId === userTeamId);
  }

  if (user.role === 'counsellor') {
    const recordOwnerId = record[ownerField]?.toString();
    const userId = user._id?.toString();
    return Boolean(userId && recordOwnerId && recordOwnerId === userId);
  }

  return false;
};

module.exports = {
  authorizeRoles,
  buildDataScope,
  canAccessRecord,
};
