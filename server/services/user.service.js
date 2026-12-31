const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const Team = require('../models/team.model');
const TeamMembership = require('../models/teamMembership.model');
const Lead = require('../models/lead.model');
const ApiError = require('../utils/ApiError');

const listScopedUsers = async (currentUser) => {
  const filter = currentUser.role === 'admin' ? {} : { isActive: true };

  if (currentUser.role === 'manager') {
    filter.currentTeamId = currentUser.currentTeamId || null;
  } else if (currentUser.role === 'counsellor') {
    filter._id = currentUser._id;
  }

  return User.find(filter)
    .select('name email role currentTeamId isActive createdAt')
    .sort({ name: 1 })
    .lean();
};

const createUser = async (payload) => {
  const existing = await User.findOne({ email: payload.email }).lean();
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  if (payload.currentTeamId) {
    const team = await Team.findById(payload.currentTeamId).lean();
    if (!team) {
      throw new ApiError(404, 'Assigned team not found');
    }
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const user = await User.create({
    name: payload.name,
    email: payload.email,
    passwordHash,
    role: payload.role,
    currentTeamId: payload.currentTeamId || null,
    isActive: true,
  });

  if (user.currentTeamId) {
    await TeamMembership.create({
      userId: user._id,
      teamId: user.currentTeamId,
      validFrom: new Date(),
      validTo: null,
    });
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    currentTeamId: user.currentTeamId,
    isActive: user.isActive,
  };
};

const updateUser = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (payload.currentTeamId) {
    const team = await Team.findById(payload.currentTeamId).lean();
    if (!team) {
      throw new ApiError(404, 'Target team not found');
    }
  }

  const prevTeamId = user.currentTeamId ? user.currentTeamId.toString() : null;
  const nextTeamId =
    payload.currentTeamId !== undefined
      ? payload.currentTeamId
        ? payload.currentTeamId.toString()
        : null
      : prevTeamId;

  if (payload.role !== undefined) user.role = payload.role;
  if (payload.isActive !== undefined) user.isActive = payload.isActive;
  if (payload.currentTeamId !== undefined) {
    user.currentTeamId = payload.currentTeamId || null;
  }

  await user.save();

  // Preserve historical TeamMembership and apply open vs closed Lead board rules
  if (payload.currentTeamId !== undefined && prevTeamId !== nextTeamId) {
    const now = new Date();
    await TeamMembership.updateMany(
      { userId: user._id, validTo: null },
      { $set: { validTo: now } }
    );

    if (nextTeamId) {
      await TeamMembership.create({
        userId: user._id,
        teamId: nextTeamId,
        validFrom: now,
        validTo: null,
      });

      // Open work moves with the counsellor; admitted/lost work stays on old team's board
      await Promise.all([
        Lead.updateMany(
          { ownerId: user._id, status: { $in: ['new', 'open'] } },
          { $set: { currentTeamId: nextTeamId, boardTeamId: nextTeamId } }
        ),
        Lead.updateMany(
          { ownerId: user._id, status: { $in: ['admitted', 'lost'] } },
          { $set: { currentTeamId: nextTeamId } }
        ),
      ]);
    }
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    currentTeamId: user.currentTeamId,
    isActive: user.isActive,
  };
};

module.exports = {
  listScopedUsers,
  createUser,
  updateUser,
};
