const { DateTime } = require('luxon');
const env = require('../config/env');
const Lead = require('../models/lead.model');
const EnquiryEvent = require('../models/enquiryEvent.model');
const ApiError = require('../utils/ApiError');
const { buildDataScope, canAccessRecord } = require('../middleware/role.middleware');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildDateRange = (startDate, endDate) => {
  const range = {};
  if (startDate) {
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(startDate)
      ? DateTime.fromISO(startDate, { zone: env.timezone }).startOf('day')
      : DateTime.fromISO(startDate, { zone: env.timezone });
    if (dt.isValid) range.$gte = dt.toJSDate();
  }
  if (endDate) {
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ? DateTime.fromISO(endDate, { zone: env.timezone }).endOf('day')
      : DateTime.fromISO(endDate, { zone: env.timezone });
    if (dt.isValid) range.$lte = dt.toJSDate();
  }
  return Object.keys(range).length > 0 ? range : null;
};

const buildLeadsFilter = (user, query) => {
  const { search, startDate, endDate, ownerId, status, source, program } = query;

  const scopeFilter = buildDataScope(user, {
    ownerField: 'ownerId',
    teamField: 'boardTeamId',
  });

  const userFilter = {};
  if (status) userFilter.status = status;
  if (source) userFilter.source = source;
  if (program) userFilter.program = program;
  if (ownerId && user.role !== 'counsellor') {
    userFilter.ownerId = ownerId;
  }

  const dateRange = buildDateRange(startDate, endDate);
  if (dateRange) {
    userFilter.lastEnquiryAt = dateRange;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    userFilter.$or = [
      { normalizedPhone: safeRegex },
      { studentName: safeRegex },
      { email: safeRegex },
    ];
  }

  return Object.keys(scopeFilter).length > 0 && Object.keys(userFilter).length > 0
    ? { $and: [scopeFilter, userFilter] }
    : Object.keys(scopeFilter).length > 0
      ? scopeFilter
      : userFilter;
};

const listLeads = async (user, query) => {
  const { page, limit, sortBy, sortOrder } = query;
  const finalFilter = buildLeadsFilter(user, query);

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const [items, total] = await Promise.all([
    Lead.find(finalFilter)
      .select(
        'normalizedPhone studentName email ownerId currentTeamId boardTeamId source program location status expectedValue lastEnquiryAt createdAt'
      )
      .populate('ownerId', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(finalFilter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const exportLeads = async (user, query) => {
  const finalFilter = buildLeadsFilter(user, query);
  const sort = {
    [query.sortBy || 'lastEnquiryAt']: query.sortOrder === 'asc' ? 1 : -1,
  };

  return Lead.find(finalFilter)
    .select(
      'normalizedPhone studentName email ownerId source program location status expectedValue lastEnquiryAt'
    )
    .populate('ownerId', 'name email')
    .sort(sort)
    .limit(5000)
    .lean();
};

const getLeadById = async (user, leadId) => {
  const lead = await Lead.findById(leadId)
    .select(
      'normalizedPhone studentName email ownerId currentTeamId boardTeamId source program location status expectedValue lastEnquiryAt createdAt updatedAt'
    )
    .populate('ownerId', 'name email role')
    .populate('boardTeamId', 'name')
    .lean();

  if (!lead) {
    throw new ApiError(404, 'Lead not found');
  }

  const allowed = canAccessRecord(
    user,
    {
      ...lead,
      ownerId: lead.ownerId?._id || lead.ownerId,
      boardTeamId: lead.boardTeamId?._id || lead.boardTeamId,
    },
    { ownerField: 'ownerId', teamField: 'boardTeamId' }
  );

  if (!allowed) {
    throw new ApiError(403, 'You do not have permission to view this lead');
  }

  const enquiryEvents = await EnquiryEvent.find({ leadId: lead._id })
    .select('counsellorId source program location occurredAt')
    .populate('counsellorId', 'name email')
    .sort({ occurredAt: -1 })
    .limit(50)
    .lean();

  return {
    lead,
    enquiryEvents,
  };
};

module.exports = {
  listLeads,
  getLeadById,
  exportLeads,
};
