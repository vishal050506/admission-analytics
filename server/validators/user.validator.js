const { z } = require('zod');
const { USER_ROLES } = require('../models/user.model');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const userIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid user ID format'),
});

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Invalid email').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(USER_ROLES).default('counsellor'),
  currentTeamId: z
    .string()
    .regex(objectIdRegex, 'Invalid team ID')
    .nullable()
    .optional()
    .default(null),
});

const updateUserSchema = z
  .object({
    role: z.enum(USER_ROLES).optional(),
    currentTeamId: z
      .string()
      .regex(objectIdRegex, 'Invalid team ID')
      .nullable()
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

module.exports = {
  userIdParamSchema,
  createUserSchema,
  updateUserSchema,
};
