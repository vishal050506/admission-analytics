const express = require('express');
const leadController = require('../controllers/lead.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  leadIdParamSchema,
  listLeadsQuerySchema,
} = require('../validators/lead.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate(listLeadsQuerySchema, 'query'), leadController.getLeads);
router.get('/export', validate(listLeadsQuerySchema, 'query'), leadController.exportLeadsCsv);
router.get('/:id', validate(leadIdParamSchema, 'params'), leadController.getLeadById);

module.exports = router;
