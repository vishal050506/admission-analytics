const Dashboard = require('../models/dashboard.model');
const ApiError = require('../utils/ApiError');

const resolveSharedTeams = (user, visibility, requestedTeams = []) => {
  if (visibility !== 'team') return [];

  if (user.role === 'counsellor') {
    throw new ApiError(
      403,
      'Counsellors can only create personal (private) dashboards'
    );
  }

  if (user.role === 'manager') {
    if (!user.currentTeamId) {
      throw new ApiError(403, 'Manager has no assigned team to share with');
    }
    const ownTeamId = user.currentTeamId.toString();
    const hasUnauthorizedTeam = (requestedTeams || []).some(
      (t) => t.toString() !== ownTeamId
    );
    if (hasUnauthorizedTeam) {
      throw new ApiError(
        403,
        'Managers can only share dashboards with their own team'
      );
    }
    return [user.currentTeamId];
  }

  // Admin can share with any specified teams
  return requestedTeams;
};

const canViewDashboard = (user, dashboard) => {
  if (user.role === 'admin') return true;
  const creatorId = dashboard.createdBy?._id?.toString() || dashboard.createdBy?.toString();
  if (creatorId === user._id.toString()) return true;

  if (dashboard.visibility === 'team' && user.currentTeamId) {
    const userTeam = user.currentTeamId.toString();
    return (dashboard.sharedWithTeams || []).some(
      (t) => t.toString() === userTeam
    );
  }
  return false;
};

const canModifyDashboard = (user, dashboard) => {
  if (user.role === 'admin') return true;
  const creatorId = dashboard.createdBy?._id?.toString() || dashboard.createdBy?.toString();
  return creatorId === user._id.toString();
};

const createDashboard = async (user, payload) => {
  const visibility = payload.visibility || 'private';
  const sharedWithTeams = resolveSharedTeams(
    user,
    visibility,
    payload.sharedWithTeams
  );

  const dashboard = await Dashboard.create({
    name: payload.name,
    createdBy: user._id,
    visibility,
    sharedWithTeams,
    charts: payload.charts || [],
  });

  return dashboard;
};

const listDashboards = async (user) => {
  const filter =
    user.role === 'admin'
      ? {}
      : {
          $or: [
            { createdBy: user._id },
            ...(user.currentTeamId
              ? [{ visibility: 'team', sharedWithTeams: user.currentTeamId }]
              : []),
          ],
        };

  return Dashboard.find(filter)
    .select('name createdBy visibility sharedWithTeams charts createdAt updatedAt')
    .populate('createdBy', 'name email role')
    .sort({ updatedAt: -1 })
    .lean();
};

const getDashboardById = async (user, dashboardId) => {
  const dashboard = await Dashboard.findById(dashboardId)
    .populate('createdBy', 'name email role')
    .lean();

  if (!dashboard) {
    throw new ApiError(404, 'Dashboard not found');
  }

  if (!canViewDashboard(user, dashboard)) {
    throw new ApiError(403, 'You do not have permission to view this dashboard');
  }

  return dashboard;
};

const updateDashboard = async (user, dashboardId, payload) => {
  const dashboard = await Dashboard.findById(dashboardId);

  if (!dashboard) {
    throw new ApiError(404, 'Dashboard not found');
  }

  if (!canModifyDashboard(user, dashboard)) {
    throw new ApiError(
      403,
      'Only the dashboard owner or an administrator can modify this dashboard'
    );
  }

  if (payload.name !== undefined) dashboard.name = payload.name;
  if (payload.visibility !== undefined) {
    dashboard.visibility = payload.visibility;
    dashboard.sharedWithTeams = resolveSharedTeams(
      user,
      payload.visibility,
      payload.sharedWithTeams ?? dashboard.sharedWithTeams
    );
  } else if (payload.sharedWithTeams !== undefined) {
    dashboard.sharedWithTeams = resolveSharedTeams(
      user,
      dashboard.visibility,
      payload.sharedWithTeams
    );
  }

  if (payload.charts !== undefined) {
    dashboard.charts = payload.charts;
  }

  await dashboard.save();
  return dashboard.toObject();
};

const deleteDashboard = async (user, dashboardId) => {
  const dashboard = await Dashboard.findById(dashboardId);
  if (!dashboard) {
    throw new ApiError(404, 'Dashboard not found');
  }
  if (!canModifyDashboard(user, dashboard)) {
    throw new ApiError(
      403,
      'Only the dashboard owner or an administrator can delete this dashboard'
    );
  }
  await dashboard.deleteOne();
  return { id: dashboardId };
};

module.exports = {
  createDashboard,
  listDashboards,
  getDashboardById,
  updateDashboard,
  deleteDashboard,
};
