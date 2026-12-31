const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { authenticate, csrfProtect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  analyticsQuerySchema,
  analyticsDrilldownSchema,
} = require('../validators/analytics.validator');

const router = express.Router();

router.use(authenticate);

router.get('/sources', analyticsController.getDataSources);

router.post(
  '/query',
  csrfProtect,
  validate(analyticsQuerySchema),
  analyticsController.queryAnalytics
);

router.post(
  '/drilldown',
  csrfProtect,
  validate(analyticsDrilldownSchema),
  analyticsController.drilldownAnalytics
);

module.exports = router;
