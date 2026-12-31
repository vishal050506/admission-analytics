const { z } = require('zod');
const {
  DATA_SOURCES,
  CHART_TYPES,
  LEAD_METRICS,
  INVOICE_METRICS,
  ALLOWED_DIMENSIONS,
  analyticsFiltersSchema,
} = require('./analytics.validator');
const { DASHBOARD_VISIBILITY } = require('../models/dashboard.model');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const dashboardIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid dashboard ID format'),
});

const chartWidgetSchema = z
  .object({
    widgetId: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1, 'Chart title is required').max(120),
    dataSource: z.enum(DATA_SOURCES),
    chartType: z.enum(CHART_TYPES),
    metric: z.enum([...LEAD_METRICS, ...INVOICE_METRICS]),
    dimension: z.enum(ALLOWED_DIMENSIONS).nullable().optional().default(null),
    filters: analyticsFiltersSchema.optional().default({}),
    drillDownConfig: z
      .object({
        enabled: z.boolean().default(true),
        secondaryDimension: z.enum(ALLOWED_DIMENSIONS).nullable().optional().default(null),
      })
      .strict()
      .nullable()
      .optional()
      .default(null),
    layout: z
      .object({
        x: z.number().int().min(0).default(0),
        y: z.number().int().min(0).default(0),
        w: z.number().int().min(1).max(12).default(6),
        h: z.number().int().min(1).max(20).default(4),
      })
      .default({ x: 0, y: 0, w: 6, h: 4 }),
  })
  .superRefine((widget, ctx) => {
    if (
      widget.dataSource === 'leads' &&
      !LEAD_METRICS.includes(widget.metric)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${widget.metric}' is not valid for dataSource 'leads'`,
      });
    }
    if (
      widget.dataSource === 'invoices' &&
      !INVOICE_METRICS.includes(widget.metric)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metric'],
        message: `Metric '${widget.metric}' is not valid for dataSource 'invoices'`,
      });
    }
  });

const createDashboardSchema = z.object({
  name: z.string().trim().min(1, 'Dashboard name is required').max(120),
  visibility: z.enum(DASHBOARD_VISIBILITY).default('private'),
  sharedWithTeams: z
    .array(z.string().regex(objectIdRegex, 'Invalid team ID'))
    .max(20)
    .optional()
    .default([]),
  charts: z.array(chartWidgetSchema).max(20).optional().default([]),
});

const updateDashboardSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    visibility: z.enum(DASHBOARD_VISIBILITY).optional(),
    sharedWithTeams: z
      .array(z.string().regex(objectIdRegex, 'Invalid team ID'))
      .max(20)
      .optional(),
    charts: z.array(chartWidgetSchema).max(20).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

module.exports = {
  dashboardIdParamSchema,
  chartWidgetSchema,
  createDashboardSchema,
  updateDashboardSchema,
};
