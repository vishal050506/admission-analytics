const Lead = require('../models/lead.model');
const Invoice = require('../models/invoice.model');

/**
 * Central configuration registry for analytics data sources.
 *
 * Adding a new data source here automatically enables:
 *  - Request validation in analytics.validator.js
 *  - Metadata discovery via GET /api/v1/analytics/sources
 *  - Dynamic dropdowns in the Chart Builder UI
 *  - Generic RBAC-scoped aggregation & drill-down in analytics.service.js
 */
const DATA_SOURCE_REGISTRY = {
  leads: {
    key: 'leads',
    label: 'Leads',
    description: 'Deduplicated student enquiries and admissions pipeline',
    model: Lead,
    engine: 'leads',
    rbac: {
      type: 'lead_scope',
      ownerField: 'ownerId',
      teamField: 'boardTeamId',
    },
    dateField: 'lastEnquiryAt',
    defaultSortField: 'lastEnquiryAt',
    selectFields:
      'normalizedPhone studentName email source program location status expectedValue ownerId boardTeamId lastEnquiryAt',
    dimensions: [
      { key: 'status', label: 'Lead Status', field: 'status', type: 'string' },
      { key: 'counsellor', label: 'Counsellor', field: 'ownerId', type: 'user' },
      { key: 'source', label: 'Lead Source', field: 'source', type: 'string' },
      { key: 'program', label: 'Program / Course', field: 'program', type: 'string' },
      { key: 'location', label: 'City / Region', field: 'location', type: 'string' },
      { key: 'businessMonth', label: 'Business Month (25th Close)', field: 'lastEnquiryAt', type: 'date' },
      { key: 'businessDate', label: 'Business Day (7 PM IST Cutoff)', field: 'lastEnquiryAt', type: 'date' },
    ],
    metrics: [
      { key: 'total_leads', label: 'Total Leads', valueType: 'number', defaultDimension: null },
      { key: 'leads_by_status', label: 'Leads by Status', valueType: 'number', defaultDimension: 'status' },
      { key: 'leads_by_counsellor', label: 'Leads by Counsellor', valueType: 'number', defaultDimension: 'counsellor' },
      { key: 'leads_by_source', label: 'Leads by Source', valueType: 'number', defaultDimension: 'source' },
      { key: 'leads_by_program', label: 'Leads by Program', valueType: 'number', defaultDimension: 'program' },
      { key: 'leads_over_time', label: 'Leads Over Time', valueType: 'number', defaultDimension: 'businessMonth' },
    ],
    statusOptions: [
      { value: 'new', label: 'New' },
      { value: 'contacted', label: 'Contacted' },
      { value: 'qualified', label: 'Qualified' },
      { value: 'admitted', label: 'Admitted' },
      { value: 'lost', label: 'Lost' },
    ],
  },

  invoices: {
    key: 'invoices',
    label: 'Invoices',
    description: 'Fee payments, refunds, and net revenue transactions',
    model: Invoice,
    engine: 'invoices',
    rbac: {
      type: 'counsellor_team',
      ownerField: 'counsellorId',
    },
    dateField: 'createdAt',
    defaultSortField: 'createdAt',
    selectFields: 'leadId counsellorId amount status paidAt refundedAt createdAt',
    dimensions: [
      { key: 'status', label: 'Invoice Status', field: 'status', type: 'string' },
      { key: 'counsellor', label: 'Counsellor', field: 'counsellorId', type: 'user' },
      { key: 'program', label: 'Program / Course', field: 'program', type: 'lead_ref' },
      { key: 'source', label: 'Lead Source', field: 'source', type: 'lead_ref' },
      { key: 'location', label: 'City / Region', field: 'location', type: 'lead_ref' },
      { key: 'businessMonth', label: 'Business Month (25th Close)', field: 'paidAt', type: 'date' },
      { key: 'businessDate', label: 'Business Day (7 PM IST Cutoff)', field: 'paidAt', type: 'date' },
    ],
    metrics: [
      { key: 'total_revenue', label: 'Total Net Revenue', valueType: 'currency', defaultDimension: null },
      { key: 'revenue_by_counsellor', label: 'Revenue by Counsellor', valueType: 'currency', defaultDimension: 'counsellor' },
      { key: 'revenue_by_program', label: 'Revenue by Program', valueType: 'currency', defaultDimension: 'program' },
      { key: 'revenue_over_time', label: 'Revenue Over Time', valueType: 'currency', defaultDimension: 'businessMonth' },
      { key: 'refund_totals', label: 'Refund Totals', valueType: 'currency', defaultDimension: null },
      { key: 'invoice_counts', label: 'Invoice Counts', valueType: 'number', defaultDimension: null },
    ],
    statusOptions: [
      { value: 'pending', label: 'Pending' },
      { value: 'paid', label: 'Paid' },
      { value: 'refunded', label: 'Refunded' },
      { value: 'partially_refunded', label: 'Partially Refunded' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
  },
};

const DATA_SOURCE_KEYS = Object.keys(DATA_SOURCE_REGISTRY);

const ALL_METRIC_KEYS = Array.from(
  new Set(
    Object.values(DATA_SOURCE_REGISTRY).flatMap((src) =>
      src.metrics.map((m) => m.key)
    )
  )
);

const ALL_DIMENSION_KEYS = Array.from(
  new Set(
    Object.values(DATA_SOURCE_REGISTRY).flatMap((src) =>
      src.dimensions.map((d) => d.key)
    )
  )
);

const getDataSourceConfig = (key) => DATA_SOURCE_REGISTRY[key] || null;

const isMetricValidForSource = (sourceKey, metricKey) => {
  const src = getDataSourceConfig(sourceKey);
  if (!src) return false;
  return src.metrics.some((m) => m.key === metricKey);
};

const getMetricDefaultDimension = (metricKey) => {
  for (const src of Object.values(DATA_SOURCE_REGISTRY)) {
    const found = src.metrics.find((m) => m.key === metricKey);
    if (found) return found.defaultDimension ?? null;
  }
  return null;
};

const getPublicDataSourcesMetadata = () =>
  Object.values(DATA_SOURCE_REGISTRY).map((src) => ({
    key: src.key,
    label: src.label,
    description: src.description,
    dimensions: src.dimensions.map(({ key, label, type }) => ({
      key,
      label,
      type,
    })),
    metrics: src.metrics.map(({ key, label, valueType, defaultDimension }) => ({
      key,
      label,
      valueType,
      defaultDimension,
    })),
    statusOptions: src.statusOptions || [],
  }));

module.exports = {
  DATA_SOURCE_REGISTRY,
  DATA_SOURCE_KEYS,
  ALL_METRIC_KEYS,
  ALL_DIMENSION_KEYS,
  getDataSourceConfig,
  isMetricValidForSource,
  getMetricDefaultDimension,
  getPublicDataSourcesMetadata,
};
