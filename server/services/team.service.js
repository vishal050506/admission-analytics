const Team = require('../models/team.model');

const listScopedTeams = async (user) => {
  const filter = { isActive: true };
  if (user.role !== 'admin') {
    filter._id = user.currentTeamId || null;
  }

  return Team.find(filter)
    .select('name description managerId isActive')
    .populate('managerId', 'name email')
    .sort({ name: 1 })
    .lean();
};

module.exports = {
  listScopedTeams,
};
