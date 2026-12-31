const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const { signAuthToken } = require('../utils/generateToken');

const sanitizeUser = (user) => {
  const teamObj =
    user.currentTeamId && typeof user.currentTeamId === 'object' && user.currentTeamId.name
      ? user.currentTeamId
      : null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    currentTeamId: teamObj
      ? teamObj._id.toString()
      : user.currentTeamId
        ? user.currentTeamId.toString()
        : null,
    teamName: teamObj ? teamObj.name : null,
    isActive: user.isActive,
  };
};

const loginWithCredentials = async ({ email, password }) => {
  const userQuery = User.findOne({ email }).select('+passwordHash');
  const user =
    typeof userQuery.populate === 'function'
      ? await userQuery.populate('currentTeamId', 'name')
      : await userQuery;

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact an administrator.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signAuthToken({
    sub: user._id.toString(),
  });

  return {
    user: sanitizeUser(user),
    token,
  };
};

const getAuthenticatedUser = async (userId) => {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new ApiError(401, 'User not found');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }
  return sanitizeUser(user);
};

module.exports = {
  sanitizeUser,
  loginWithCredentials,
  getAuthenticatedUser,
};
