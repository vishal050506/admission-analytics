const mongoose = require('mongoose');
const Lead = require('../models/lead.model');
const Invoice = require('../models/invoice.model');
const InvoiceTransaction = require('../models/invoiceTransaction.model');
const User = require('../models/user.model');
const {
  getDateFilterRange,
  buildMongoBusinessDayExpr,
  buildMongoBusinessMonthExpr,
} = require('../utils/businessDate');
const {
  EXCLUDED_INVOICE_STATUSES,
  buildSignedTransactionAmountExpr,
} = require('../utils/revenueCalculator');
const {
  getDataSourceConfig,
  getMetricDefaultDimension,
} = require('../config/dataSources');
const queryCache = require('../utils/queryCache');

const toObjectId = (id) =>
  id instanceof mongoose.Types.ObjectId
    ? id
    : new mongoose.Types.ObjectId(String(id));

const resolveEffectiveDimension = (metric, dimension) => {
  if (dimension) return dimension;
  return getMetricDefaultDimension(metric);
};

/**
 * Shared RBAC + filter builder for Leads (used by both analytics and drill-down).
 */
const buildLeadsMatchFilter = (user, filters = {}) => {
  const scope = {};
  if (user.role === 'manager') {
    scope.boardTeamId = user.currentTeamId ? toObjectId(user.currentTeamId) : null;
  } else if (user.role === 'counsellor') {
    scope.ownerId = toObjectId(user._id);
  }

  const userFilter = {};
  if (filters.status) userFilter.status = filters.status;
  if (filters.source) userFilter.source = filters.source;
  if (filters.program) userFilter.program = filters.program;
  if (filters.location) userFilter.location = filters.location;
  if (filters.ownerId && user.role !== 'counsellor') {
    userFilter.ownerId = toObjectId(filters.ownerId);
  }

  const dateRange = getDateFilterRange(filters.startDate, filters.endDate);
  if (dateRange) {
    userFilter.lastEnquiryAt = dateRange;
  }

  if (Object.keys(scope).length > 0 && Object.keys(userFilter).length > 0) {
    return { $and: [scope, userFilter] };
  }
  return Object.keys(scope).length > 0 ? scope : userFilter;
};

/**
 * Shared RBAC + filter builder for Invoices (used by both analytics and drill-down).
 */
const buildInvoicesMatchFilter = async (
  user,
  filters = {},
  { includeDate = true, includeLeadFilters = true } = {}
) => {
  const scope = {};
  if (user.role === 'counsellor') {
    scope.counsellorId = toObjectId(user._id);
  } else if (user.role === 'manager') {
    if (!user.currentTeamId) {
      scope._id = null;
    } else {
      const teamUserIds = await User.find({
        currentTeamId: user.currentTeamId,
      }).distinct('_id');
      scope.counsellorId = { $in: teamUserIds.map(toObjectId) };
    }
  }

  const userFilter = {};
  if (filters.status) userFilter.status = filters.status;
  if (filters.ownerId && user.role !== 'counsellor') {
    userFilter.counsellorId = toObjectId(filters.ownerId);
  }

  if (includeDate) {
    const dateRange = getDateFilterRange(filters.startDate, filters.endDate);
    if (dateRange) {
      userFilter.createdAt = dateRange;
    }
  }

  if (includeLeadFilters && (filters.source || filters.program || filters.location)) {
    const leadQuery = {};
    if (filters.source) leadQuery.source = filters.source;
    if (filters.program) leadQuery.program = filters.program;
    if (filters.location) leadQuery.location = filters.location;
    const leadIds = await Lead.find(leadQuery).distinct('_id');
    userFilter.leadId = { $in: leadIds.map(toObjectId) };
  }

  if (Object.keys(scope).length > 0 && Object.keys(userFilter).length > 0) {
    return { $and: [scope, userFilter] };
  }
  return Object.keys(scope).length > 0 ? scope : userFilter;
};

const buildLeadsPipeline = (matchFilter, dimension) => {
  const pipeline = [{ $match: matchFilter }];

  if (!dimension) {
    pipeline.push({ $count: 'value' });
    return pipeline;
  }

  if (dimension === 'counsellor') {
    pipeline.push(
      { $group: { _id: '$ownerId', value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          key: { $toString: '$_id' },
          label: { $ifNull: ['$user.name', 'Unknown'] },
          value: 1,
        },
      }
    );
    return pipeline;
  }

  if (dimension === 'businessMonth' || dimension === 'businessDate') {
    const dateExpr =
      dimension === 'businessMonth'
        ? buildMongoBusinessMonthExpr('$lastEnquiryAt')
        : buildMongoBusinessDayExpr('$lastEnquiryAt');

    pipeline.push(
      { $group: { _id: dateExpr, value: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 100 },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
    );
    return pipeline;
  }

  // Allowlisted string dimensions: status, source, program, location
  pipeline.push(
    {
      $group: {
        _id: { $ifNull: [`$${dimension}`, 'Unknown'] },
        value: { $sum: 1 },
      },
    },
    { $sort: { value: -1 } },
    { $limit: 50 },
    { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
  );
  return pipeline;
};

const buildInvoiceCountsPipeline = (matchFilter, dimension) => {
  const pipeline = [{ $match: matchFilter }];

  if (!dimension) {
    pipeline.push({ $count: 'value' });
    return pipeline;
  }

  if (dimension === 'counsellor') {
    pipeline.push(
      { $group: { _id: '$counsellorId', value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          key: { $toString: '$_id' },
          label: { $ifNull: ['$user.name', 'Unknown'] },
          value: 1,
        },
      }
    );
    return pipeline;
  }

  if (dimension === 'program' || dimension === 'source' || dimension === 'location') {
    pipeline.push(
      {
        $lookup: {
          from: 'leads',
          localField: 'leadId',
          foreignField: '_id',
          as: 'lead',
        },
      },
      { $unwind: { path: '$lead', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: [`$lead.${dimension}`, 'Unknown'] },
          value: { $sum: 1 },
        },
      },
      { $sort: { value: -1 } },
      { $limit: 50 },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
    );
    return pipeline;
  }

  if (dimension === 'businessMonth' || dimension === 'businessDate') {
    const dateExpr =
      dimension === 'businessMonth'
        ? buildMongoBusinessMonthExpr('$createdAt')
        : buildMongoBusinessDayExpr('$createdAt');

    pipeline.push(
      { $group: { _id: dateExpr, value: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 100 },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
    );
    return pipeline;
  }

  // status
  pipeline.push(
    {
      $group: {
        _id: { $ifNull: [`$${dimension}`, 'Unknown'] },
        value: { $sum: 1 },
      },
    },
    { $sort: { value: -1 } },
    { $limit: 50 },
    { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
  );
  return pipeline;
};

const prefixMatchFilter = (filter, prefix) => {
  if (!filter || Object.keys(filter).length === 0) return {};
  if (filter.$and) {
    return { $and: filter.$and.map((part) => prefixMatchFilter(part, prefix)) };
  }
  const prefixed = {};
  for (const [k, v] of Object.entries(filter)) {
    prefixed[`${prefix}.${k}`] = v;
  }
  return prefixed;
};

const buildRevenuePipeline = (invoiceMatchFilter, filters, metric, dimension) => {
  const pipeline = [];

  const txMatch = {};
  if (metric === 'refund_totals') {
    txMatch.type = 'refund';
  }
  const txDateRange = getDateFilterRange(filters.startDate, filters.endDate);
  if (txDateRange) {
    txMatch.occurredAt = txDateRange;
  }
  if (Object.keys(txMatch).length > 0) {
    pipeline.push({ $match: txMatch });
  }

  pipeline.push(
    {
      $lookup: {
        from: 'invoices',
        localField: 'invoiceId',
        foreignField: '_id',
        as: 'invoice',
      },
    },
    { $unwind: '$invoice' }
  );

  const invoicePostLookupMatch = {
    'invoice.status': { $nin: EXCLUDED_INVOICE_STATUSES },
    ...prefixMatchFilter(invoiceMatchFilter, 'invoice'),
  };
  pipeline.push({ $match: invoicePostLookupMatch });

  const hasLeadFilter = Boolean(
    filters.source || filters.program || filters.location
  );
  if (hasLeadFilter) {
    const leadPostMatch = {};
    if (filters.source) leadPostMatch['lead.source'] = filters.source;
    if (filters.program) leadPostMatch['lead.program'] = filters.program;
    if (filters.location) leadPostMatch['lead.location'] = filters.location;

    pipeline.push(
      {
        $lookup: {
          from: 'leads',
          localField: 'invoice.leadId',
          foreignField: '_id',
          as: 'lead',
        },
      },
      { $unwind: '$lead' },
      { $match: leadPostMatch }
    );
  }

  const valueExpr =
    metric === 'refund_totals' ? '$amount' : buildSignedTransactionAmountExpr();

  if (!dimension) {
    pipeline.push(
      { $group: { _id: null, value: { $sum: valueExpr } } },
      { $project: { _id: 0, value: 1 } }
    );
    return pipeline;
  }

  if (dimension === 'counsellor') {
    pipeline.push(
      { $group: { _id: '$invoice.counsellorId', value: { $sum: valueExpr } } },
      { $sort: { value: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          key: { $toString: '$_id' },
          label: { $ifNull: ['$user.name', 'Unknown'] },
          value: 1,
        },
      }
    );
    return pipeline;
  }

  if (dimension === 'program' || dimension === 'source' || dimension === 'location') {
    pipeline.push(
      {
        $lookup: {
          from: 'leads',
          localField: 'invoice.leadId',
          foreignField: '_id',
          as: 'lead',
        },
      },
      { $unwind: { path: '$lead', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: [`$lead.${dimension}`, 'Unknown'] },
          value: { $sum: valueExpr },
        },
      },
      { $sort: { value: -1 } },
      { $limit: 50 },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
    );
    return pipeline;
  }

  if (dimension === 'businessMonth' || dimension === 'businessDate') {
    const dateExpr =
      dimension === 'businessMonth'
        ? buildMongoBusinessMonthExpr('$occurredAt')
        : buildMongoBusinessDayExpr('$occurredAt');

    pipeline.push(
      { $group: { _id: dateExpr, value: { $sum: valueExpr } } },
      { $sort: { _id: 1 } },
      { $limit: 100 },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
    );
    return pipeline;
  }

  // status
  pipeline.push(
    { $group: { _id: '$invoice.status', value: { $sum: valueExpr } } },
    { $sort: { value: -1 } },
    { $limit: 50 },
    { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } }
  );
  return pipeline;
};

const buildConfiguredMatchFilter = async (config, user, filters = {}) => {
  const scope = {};
  const ownerField = config.rbac?.ownerField || 'ownerId';

  if (user.role === 'counsellor') {
    scope[ownerField] = toObjectId(user._id);
  } else if (user.role === 'manager') {
    if (!user.currentTeamId) {
      scope._id = null;
    } else if (config.rbac?.teamField) {
      scope[config.rbac.teamField] = toObjectId(user.currentTeamId);
    } else {
      const teamUserIds = await User.find({
        currentTeamId: user.currentTeamId,
      }).distinct('_id');
      scope[ownerField] = { $in: teamUserIds.map(toObjectId) };
    }
  }

  const userFilter = {};
  for (const dim of config.dimensions || []) {
    if (dim.type === 'string' && filters[dim.key]) {
      userFilter[dim.field] = filters[dim.key];
    }
  }
  if (filters.ownerId && user.role !== 'counsellor') {
    userFilter[ownerField] = toObjectId(filters.ownerId);
  }
  const dateRange = getDateFilterRange(filters.startDate, filters.endDate);
  if (dateRange && config.dateField) {
    userFilter[config.dateField] = dateRange;
  }

  return combineAnd(scope, userFilter);
};

const buildConfiguredPipeline = (config, matchFilter, metric, dimension) => {
  const pipeline = [{ $match: matchFilter }];
  const metricCfg = (config.metrics || []).find((m) => m.key === metric);
  const valueAcc = metricCfg?.sumField
    ? { $sum: { $ifNull: [`$${metricCfg.sumField}`, 0] } }
    : { $sum: 1 };

  if (!dimension) {
    pipeline.push({ $group: { _id: null, value: valueAcc } });
    return pipeline;
  }

  const dimCfg = (config.dimensions || []).find((d) => d.key === dimension);
  if (dimCfg?.type === 'user') {
    pipeline.push(
      { $group: { _id: `$${dimCfg.field}`, value: valueAcc } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
      {
        $project: {
          _id: 0,
          key: { $toString: '$_id' },
          label: { $ifNull: [{ $arrayElemAt: ['$userDoc.name', 0] }, 'Unknown'] },
          value: 1,
        },
      },
      { $sort: { value: -1 } }
    );
    return pipeline;
  }

  if (dimCfg?.type === 'date') {
    const dateExpr =
      dimension === 'businessMonth'
        ? buildMongoBusinessMonthExpr(`$${dimCfg.field || config.dateField}`)
        : buildMongoBusinessDayExpr(`$${dimCfg.field || config.dateField}`);
    pipeline.push(
      { $group: { _id: dateExpr, value: valueAcc } },
      { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } },
      { $sort: { key: 1 } }
    );
    return pipeline;
  }

  const fieldName = dimCfg?.field || dimension;
  pipeline.push(
    {
      $group: {
        _id: { $ifNull: [`$${fieldName}`, 'Unknown'] },
        value: valueAcc,
      },
    },
    { $project: { _id: 0, key: '$_id', label: '$_id', value: 1 } },
    { $sort: { value: -1 } }
  );
  return pipeline;
};

const runAnalyticsQuery = async (user, payload, options = {}) => {
  const cacheKey = queryCache.buildCacheKey('query', user, payload);
  if (!options.bypassCache) {
    const cachedResult = queryCache.get(cacheKey);
    if (cachedResult) {
      return { ...cachedResult, cached: true };
    }
  }

  const { dataSource, chartType, metric, dimension, filters } = payload;
  const effectiveDimension = resolveEffectiveDimension(metric, dimension);
  const sourceConfig = getDataSourceConfig(dataSource);

  let rows = [];

  if (dataSource === 'leads') {
    const matchFilter = buildLeadsMatchFilter(user, filters);
    const pipeline = buildLeadsPipeline(matchFilter, effectiveDimension);
    rows = await Lead.aggregate(pipeline);
  } else if (dataSource === 'invoices' && metric === 'invoice_counts') {
    const matchFilter = await buildInvoicesMatchFilter(user, filters, {
      includeDate: true,
    });
    const pipeline = buildInvoiceCountsPipeline(matchFilter, effectiveDimension);
    rows = await Invoice.aggregate(pipeline);
  } else if (dataSource === 'invoices') {
    const invoiceMatchFilter = await buildInvoicesMatchFilter(user, filters, {
      includeDate: false,
      includeLeadFilters: false,
    });
    const pipeline = buildRevenuePipeline(
      invoiceMatchFilter,
      filters,
      metric,
      effectiveDimension
    );
    rows = await InvoiceTransaction.aggregate(pipeline);
  } else if (sourceConfig?.model) {
    const matchFilter = await buildConfiguredMatchFilter(sourceConfig, user, filters);
    const pipeline = buildConfiguredPipeline(
      sourceConfig,
      matchFilter,
      metric,
      effectiveDimension
    );
    rows = await sourceConfig.model.aggregate(pipeline);
  }

  const result = !effectiveDimension
    ? {
        dataSource,
        chartType,
        metric,
        dimension: null,
        total: rows[0]?.value ?? 0,
        series: [],
      }
    : {
        dataSource,
        chartType,
        metric,
        dimension: effectiveDimension,
        total: rows.reduce((sum, item) => sum + (item.value || 0), 0),
        series: rows,
      };

  queryCache.set(cacheKey, result);
  return { ...result, cached: false };
};

const combineAnd = (...parts) => {
  const nonEmpty = parts.filter((p) => p && Object.keys(p).length > 0);
  if (nonEmpty.length === 0) return {};
  if (nonEmpty.length === 1) return nonEmpty[0];
  return { $and: nonEmpty };
};

const isValidObjectId = (val) => /^[0-9a-fA-F]{24}$/.test(String(val));

const buildSelectionConditions = (dataSource, selections = [], dateField = '$lastEnquiryAt') => {
  const conditions = [];

  for (const sel of selections) {
    const { dimension, value } = sel;

    if (dimension === 'counsellor') {
      if (!isValidObjectId(value)) {
        conditions.push({ _id: null });
      } else {
        const field = dataSource === 'leads' ? 'ownerId' : 'counsellorId';
        conditions.push({ [field]: toObjectId(value) });
      }
      continue;
    }

    if (dimension === 'businessMonth' || dimension === 'businessDate') {
      const expr =
        dimension === 'businessMonth'
          ? buildMongoBusinessMonthExpr(dateField)
          : buildMongoBusinessDayExpr(dateField);
      conditions.push({ $expr: { $eq: [expr, value] } });
      continue;
    }

    // status, source, program, location
    const targetVal = value === 'Unknown' ? null : value;
    conditions.push({ [dimension]: targetVal });
  }

  return conditions;
};

const executeDrilldownQuery = async (user, payload) => {
  const {
    dataSource,
    metric,
    filters,
    selections,
    mode,
    targetDimension,
    page,
    limit,
  } = payload;

  if (dataSource === 'leads') {
    const baseMatch = buildLeadsMatchFilter(user, filters);
    const selConditions = buildSelectionConditions('leads', selections, '$lastEnquiryAt');
    const finalMatch = combineAnd(baseMatch, ...selConditions);

    if (mode === 'breakdown') {
      const pipeline = buildLeadsPipeline(finalMatch, targetDimension);
      const series = await Lead.aggregate(pipeline);
      const total = series.reduce((sum, item) => sum + (item.value || 0), 0);
      return {
        mode,
        dataSource,
        metric,
        dimension: targetDimension,
        total,
        series,
      };
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Lead.find(finalMatch)
        .select(
          'normalizedPhone studentName email ownerId boardTeamId source program location status expectedValue lastEnquiryAt'
        )
        .populate('ownerId', 'name email')
        .sort({ lastEnquiryAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Lead.countDocuments(finalMatch),
    ]);

    return {
      mode,
      dataSource,
      metric,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  if (dataSource !== 'invoices') {
    const sourceConfig = getDataSourceConfig(dataSource);
    const baseMatch = await buildConfiguredMatchFilter(sourceConfig, user, filters);
    const selConditions = buildSelectionConditions(
      dataSource,
      selections,
      `$${sourceConfig?.dateField || 'createdAt'}`
    );
    const finalMatch = combineAnd(baseMatch, ...selConditions);

    if (mode === 'breakdown') {
      const pipeline = buildConfiguredPipeline(
        sourceConfig,
        finalMatch,
        metric,
        targetDimension
      );
      const series = await sourceConfig.model.aggregate(pipeline);
      const total = series.reduce((sum, item) => sum + (item.value || 0), 0);
      return {
        mode,
        dataSource,
        metric,
        dimension: targetDimension,
        total,
        series,
      };
    }

    const skip = (page - 1) * limit;
    const sortField = sourceConfig?.defaultSortField || 'createdAt';
    const [items, total] = await Promise.all([
      sourceConfig.model
        .find(finalMatch)
        .select(sourceConfig.selectFields || '')
        .sort({ [sortField]: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      sourceConfig.model.countDocuments(finalMatch),
    ]);

    return {
      mode,
      dataSource,
      metric,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  // dataSource === 'invoices'
  const isRevenueMetric = metric !== 'invoice_counts';
  const baseInvoiceMatch = await buildInvoicesMatchFilter(user, filters, {
    includeDate: !isRevenueMetric,
  });

  // Resolve lead-based selections (program, source, location) if any
  const invoiceSelConditions = [];
  const leadFilterFromSel = {};
  for (const sel of selections) {
    if (['program', 'source', 'location'].includes(sel.dimension)) {
      leadFilterFromSel[sel.dimension] = sel.value === 'Unknown' ? null : sel.value;
    } else {
      invoiceSelConditions.push(
        ...buildSelectionConditions('invoices', [sel], isRevenueMetric ? '$paidAt' : '$createdAt')
      );
    }
  }

  if (Object.keys(leadFilterFromSel).length > 0) {
    const matchingLeadIds = await Lead.find(leadFilterFromSel).distinct('_id');
    invoiceSelConditions.push({
      leadId: { $in: matchingLeadIds.map(toObjectId) },
    });
  }

  if (isRevenueMetric) {
    invoiceSelConditions.push({
      status: { $nin: EXCLUDED_INVOICE_STATUSES },
    });
  }

  const finalInvoiceMatch = combineAnd(baseInvoiceMatch, ...invoiceSelConditions);

  if (mode === 'breakdown') {
    if (isRevenueMetric) {
      const pipeline = buildRevenuePipeline(
        finalInvoiceMatch,
        filters,
        metric,
        targetDimension
      );
      const series = await InvoiceTransaction.aggregate(pipeline);
      const total = series.reduce((sum, item) => sum + (item.value || 0), 0);
      return {
        mode,
        dataSource,
        metric,
        dimension: targetDimension,
        total,
        series,
      };
    }

    const pipeline = buildInvoiceCountsPipeline(finalInvoiceMatch, targetDimension);
    const series = await Invoice.aggregate(pipeline);
    const total = series.reduce((sum, item) => sum + (item.value || 0), 0);
    return {
      mode,
      dataSource,
      metric,
      dimension: targetDimension,
      total,
      series,
    };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Invoice.find(finalInvoiceMatch)
      .select('leadId counsellorId amount status paidAt refundedAt createdAt')
      .populate('counsellorId', 'name email')
      .populate('leadId', 'normalizedPhone studentName program source')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(finalInvoiceMatch),
  ]);

  return {
    mode,
    dataSource,
    metric,
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const runDrilldownQuery = async (user, payload, options = {}) => {
  const cacheKey = queryCache.buildCacheKey('drilldown', user, payload);
  if (!options.bypassCache) {
    const cachedResult = queryCache.get(cacheKey);
    if (cachedResult) {
      return { ...cachedResult, cached: true };
    }
  }
  const result = await executeDrilldownQuery(user, payload);
  queryCache.set(cacheKey, result);
  return { ...result, cached: false };
};

module.exports = {
  resolveEffectiveDimension,
  buildLeadsMatchFilter,
  buildInvoicesMatchFilter,
  buildLeadsPipeline,
  buildInvoiceCountsPipeline,
  buildRevenuePipeline,
  runAnalyticsQuery,
  runDrilldownQuery,
};
