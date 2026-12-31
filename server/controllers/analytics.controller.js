const ApiResponse = require('../utils/ApiResponse');
const analyticsService = require('../services/analytics.service');
const { getPublicDataSourcesMetadata } = require('../config/dataSources');

const getDataSources = async (_req, res, next) => {
  try {
    const sources = getPublicDataSourcesMetadata();
    return res
      .status(200)
      .json(new ApiResponse(200, { sources }, 'Data sources metadata fetched'));
  } catch (error) {
    return next(error);
  }
};

const queryAnalytics = async (req, res, next) => {
  try {
    const bypassCache = req.query.nocache === '1' || req.query.nocache === 'true';
    const { cached, ...result } = await analyticsService.runAnalyticsQuery(
      req.user,
      req.body,
      { bypassCache }
    );
    res.setHeader('X-Cache', cached ? 'HIT' : 'MISS');
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Analytics query executed'));
  } catch (error) {
    return next(error);
  }
};

const drilldownAnalytics = async (req, res, next) => {
  try {
    const bypassCache = req.query.nocache === '1' || req.query.nocache === 'true';
    const { cached, ...result } = await analyticsService.runDrilldownQuery(
      req.user,
      req.body,
      { bypassCache }
    );
    res.setHeader('X-Cache', cached ? 'HIT' : 'MISS');
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Drill-down query executed'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDataSources,
  queryAnalytics,
  drilldownAnalytics,
};
