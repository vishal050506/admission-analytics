const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate, csrfProtect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  dashboardIdParamSchema,
  createDashboardSchema,
  updateDashboardSchema,
} = require('../validators/dashboard.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', dashboardController.getDashboards);
router.post(
  '/',
  csrfProtect,
  validate(createDashboardSchema),
  dashboardController.createDashboard
);
router.get(
  '/:id',
  validate(dashboardIdParamSchema, 'params'),
  dashboardController.getDashboardById
);
router.patch(
  '/:id',
  csrfProtect,
  validate(dashboardIdParamSchema, 'params'),
  validate(updateDashboardSchema),
  dashboardController.updateDashboard
);
router.delete(
  '/:id',
  csrfProtect,
  validate(dashboardIdParamSchema, 'params'),
  dashboardController.deleteDashboard
);

module.exports = router;
