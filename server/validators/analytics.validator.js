const { z } = require('zod');
const {
  DATA_SOURCE_KEYS,
  ALL_METRIC_KEYS,
  ALL_DIMENSION_KEYS,
  DATA_SOURCE_REGISTRY,
  isMetricValidForSource,
} = require('../config/dataSources');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const DATA_SOURCES = DATA_SOURCE_KEYS;
const CHART_TYPES = ['bar', 'line', 'pie', 'kpi'];

const LEAD_METRICS = (DATA_SOURCE_REGISTRY.leads?.metrics || []).map((m) => m.key);
const INVOICE_METRICS = (DATA_SOURCE_REGISTRY.invoices?.metrics || []).map((m) => m.key);
const ALL_METRICS = ALL_METRIC_KEYS;
const ALLOWED_DIMENSIONS = ALL_DIMENSION_KEYS;

const dateStringSchema = z
  .string()
  .datetime({ offset: true })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'));

const analyticsFiltersSchema = z
  .object({
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    ownerId: z.string().regex(objectIdRegex, 'Invalid ownerId').optional(),
    status: z.string().trim().max(40).optional(),
    source: z.string().trim().max(100).optional(),
    program: z.string().trim().max(100).optional(),
    location: z.string().trim().max(100).optional(),
  })
  .strict()
  .default({});

const analyticsQuerySchema = z
  .object({
    dataSource: z.enum(DATA_SOURCES),
    chartType: z.enum(CHART_TYPES),
    metric: z.enum(ALL_METRICS),
    dimension: z.enum(ALLOWED_DIMENSIONS).nullable().optional().default(null),
    filters: analyticsFiltersSchema,
  })
  .superRefine((data, ctx) => {
    if (!isMetricValidForSource(data.dataSource, data.metric)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource '${data.dataSource}'`,
      });
    }
  });

const drilldownSelectionSchema = z.object({
  dimension: z.enum(ALLOWED_DIMENSIONS),
  value: z.string().trim().min(1).max(120),
});

const analyticsDrilldownSchema = z
  .object({
    dataSource: z.enum(DATA_SOURCES),
    metric: z.enum(ALL_METRICS),
    filters: analyticsFiltersSchema,
    selections: z.array(drilldownSelectionSchema).min(1).max(3),
    mode: z.enum(['breakdown', 'records']).default('records'),
    targetDimension: z.enum(ALLOWED_DIMENSIONS).nullable().optional().default(null),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .superRefine((data, ctx) => {
    if (!isMetricValidForSource(data.dataSource, data.metric)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource '${data.dataSource}'`,
      });
    }
    if (data.mode === 'breakdown' && !data.targetDimension) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetDimension'],
        message: 'targetDimension is required when mode is breakdown',
      });
    }
  });

module.exports = {
  DATA_SOURCES,
  CHART_TYPES,
  LEAD_METRICS,
  INVOICE_METRICS,
  ALLOWED_DIMENSIONS,
  analyticsFiltersSchema,
  analyticsQuerySchema,
  analyticsDrilldownSchema,
};
