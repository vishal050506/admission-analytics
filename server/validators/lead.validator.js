const { z } = require('zod');
const { LEAD_STATUSES } = require('../models/lead.model');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const leadIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid lead ID format'),
});

const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  startDate: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  endDate: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  ownerId: z.string().regex(objectIdRegex, 'Invalid ownerId').optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  source: z.string().trim().max(100).optional(),
  program: z.string().trim().max(100).optional(),
  sortBy: z
    .enum(['lastEnquiryAt', 'expectedValue', 'createdAt', 'status'])
    .default('lastEnquiryAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

module.exports = {
  leadIdParamSchema,
  listLeadsQuerySchema,
};
