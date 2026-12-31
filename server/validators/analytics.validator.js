const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const DATA_SOURCES = ['leads', 'invoices'];
const CHART_TYPES = ['bar', 'line', 'pie', 'kpi'];

const LEAD_METRICS = [
  'total_leads',
  'leads_by_status',
  'leads_by_counsellor',
  'leads_by_source',
  'leads_by_program',
  'leads_over_time',
];

const INVOICE_METRICS = [
  'total_revenue',
  'revenue_by_counsellor',
  'revenue_by_program',
  'revenue_over_time',
  'refund_totals',
  'invoice_counts',
];

const ALL_METRICS = [...LEAD_METRICS, ...INVOICE_METRICS];

const ALLOWED_DIMENSIONS = [
  'status',
  'counsellor',
  'source',
  'program',
  'location',
  'businessMonth',
  'businessDate',
];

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
    if (data.dataSource === 'leads' && !LEAD_METRICS.includes(data.metric)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource 'leads'`,
      });
    }
    if (
      data.dataSource === 'invoices' &&
      !INVOICE_METRICS.includes(data.metric)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource 'invoices'`,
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
    if (data.dataSource === 'leads' && !LEAD_METRICS.includes(data.metric)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource 'leads'`,
      });
    }
    if (
      data.dataSource === 'invoices' &&
      !INVOICE_METRICS.includes(data.metric)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${data.metric}' is not valid for dataSource 'invoices'`,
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
