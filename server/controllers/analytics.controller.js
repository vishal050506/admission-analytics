const ApiResponse = require('../utils/ApiResponse');
const analyticsService = require('../services/analytics.service');

const queryAnalytics = async (req, res, next) => {
  try {
    const result = await analyticsService.runAnalyticsQuery(req.user, req.body);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Analytics query executed'));
  } catch (error) {
    return next(error);
  }
};

const drilldownAnalytics = async (req, res, next) => {
  try {
    const result = await analyticsService.runDrilldownQuery(req.user, req.body);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Drill-down query executed'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  queryAnalytics,
  drilldownAnalytics,
};
