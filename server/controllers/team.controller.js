const ApiResponse = require('../utils/ApiResponse');
const teamService = require('../services/team.service');

const getTeams = async (req, res, next) => {
  try {
    const teams = await teamService.listScopedTeams(req.user);
    return res
      .status(200)
      .json(new ApiResponse(200, { teams }, 'Teams fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTeams,
};
