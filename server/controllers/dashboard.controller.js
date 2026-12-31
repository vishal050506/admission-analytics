const ApiResponse = require('../utils/ApiResponse');
const dashboardService = require('../services/dashboard.service');

const createDashboard = async (req, res, next) => {
  try {
    const dashboard = await dashboardService.createDashboard(req.user, req.body);
    return res
      .status(201)
      .json(new ApiResponse(201, { dashboard }, 'Dashboard created successfully'));
  } catch (error) {
    return next(error);
  }
};

const getDashboards = async (req, res, next) => {
  try {
    const dashboards = await dashboardService.listDashboards(req.user);
    return res
      .status(200)
      .json(
        new ApiResponse(200, { dashboards }, 'Dashboards fetched successfully')
      );
  } catch (error) {
    return next(error);
  }
};

const getDashboardById = async (req, res, next) => {
  try {
    const dashboard = await dashboardService.getDashboardById(
      req.user,
      req.params.id
    );
    return res
      .status(200)
      .json(new ApiResponse(200, { dashboard }, 'Dashboard fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

const updateDashboard = async (req, res, next) => {
  try {
    const dashboard = await dashboardService.updateDashboard(
      req.user,
      req.params.id,
      req.body
    );
    return res
      .status(200)
      .json(new ApiResponse(200, { dashboard }, 'Dashboard updated successfully'));
  } catch (error) {
    return next(error);
  }
};

const deleteDashboard = async (req, res, next) => {
  try {
    const result = await dashboardService.deleteDashboard(req.user, req.params.id);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Dashboard deleted successfully'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createDashboard,
  getDashboards,
  getDashboardById,
  updateDashboard,
  deleteDashboard,
};
