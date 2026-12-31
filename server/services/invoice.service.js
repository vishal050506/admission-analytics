const { DateTime } = require('luxon');
const env = require('../config/env');
const Invoice = require('../models/invoice.model');
const InvoiceTransaction = require('../models/invoiceTransaction.model');
const Lead = require('../models/lead.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');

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

const getInvoiceScopeFilter = async (user) => {
  if (user.role === 'admin') {
    return {};
  }

  if (user.role === 'counsellor') {
    return { counsellorId: user._id };
  }

  if (user.role === 'manager') {
    if (!user.currentTeamId) {
      return { _id: null };
    }
    const teamUserIds = await User.find({
      currentTeamId: user.currentTeamId,
    }).distinct('_id');
    return { counsellorId: { $in: teamUserIds } };
  }

  return { _id: null };
};

const buildInvoicesFilter = async (user, query) => {
  const { search, startDate, endDate, ownerId, status, source, program } = query;

  const scopeFilter = await getInvoiceScopeFilter(user);
  const userFilter = {};

  if (status) userFilter.status = status;
  if (ownerId && user.role !== 'counsellor') {
    userFilter.counsellorId = ownerId;
  }

  const dateRange = buildDateRange(startDate, endDate);
  if (dateRange) {
    userFilter.createdAt = dateRange;
  }

  if (source || program || search) {
    const leadQuery = {};
    if (source) leadQuery.source = source;
    if (program) leadQuery.program = program;
    if (search) {
      const safeRegex = new RegExp(escapeRegex(search), 'i');
      leadQuery.$or = [
        { normalizedPhone: safeRegex },
        { studentName: safeRegex },
        { email: safeRegex },
      ];
    }
    const matchingLeadIds = await Lead.find(leadQuery).distinct('_id');
    userFilter.leadId = { $in: matchingLeadIds };
  }

  return Object.keys(scopeFilter).length > 0 && Object.keys(userFilter).length > 0
    ? { $and: [scopeFilter, userFilter] }
    : Object.keys(scopeFilter).length > 0
      ? scopeFilter
      : userFilter;
};

const listInvoices = async (user, query) => {
  const { page, limit, sortBy, sortOrder } = query;
  const finalFilter = await buildInvoicesFilter(user, query);

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const [items, total] = await Promise.all([
    Invoice.find(finalFilter)
      .select('leadId counsellorId amount status paidAt refundedAt createdAt')
      .populate('counsellorId', 'name email')
      .populate('leadId', 'normalizedPhone studentName email program source')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(finalFilter),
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

const exportInvoices = async (user, query) => {
  const finalFilter = await buildInvoicesFilter(user, query);
  const sort = {
    [query.sortBy || 'createdAt']: query.sortOrder === 'asc' ? 1 : -1,
  };

  return Invoice.find(finalFilter)
    .select('leadId counsellorId amount status paidAt refundedAt createdAt')
    .populate('counsellorId', 'name email')
    .populate('leadId', 'normalizedPhone studentName email program source')
    .sort(sort)
    .limit(5000)
    .lean();
};

const getInvoiceById = async (user, invoiceId) => {
  const invoice = await Invoice.findById(invoiceId)
    .select('leadId counsellorId amount status paidAt refundedAt createdAt updatedAt')
    .populate('counsellorId', 'name email currentTeamId')
    .populate('leadId', 'normalizedPhone studentName email program source boardTeamId')
    .lean();

  if (!invoice) {
    throw new ApiError(404, 'Invoice not found');
  }

  let allowed = false;
  if (user.role === 'admin') {
    allowed = true;
  } else if (user.role === 'counsellor') {
    const ownerId = invoice.counsellorId?._id?.toString() || invoice.counsellorId?.toString();
    allowed = ownerId === user._id.toString();
  } else if (user.role === 'manager') {
    const counsellorTeamId = invoice.counsellorId?.currentTeamId?.toString();
    const userTeamId = user.currentTeamId?.toString();
    allowed = Boolean(userTeamId && counsellorTeamId && counsellorTeamId === userTeamId);
  }

  if (!allowed) {
    throw new ApiError(403, 'You do not have permission to view this invoice');
  }

  const transactions = await InvoiceTransaction.find({ invoiceId: invoice._id })
    .select('type amount occurredAt')
    .sort({ occurredAt: -1 })
    .limit(50)
    .lean();

  return {
    invoice,
    transactions,
  };
};

module.exports = {
  listInvoices,
  getInvoiceById,
  exportInvoices,
};
