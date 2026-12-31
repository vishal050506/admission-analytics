const express = require('express');
const invoiceController = require('../controllers/invoice.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  invoiceIdParamSchema,
  listInvoicesQuerySchema,
} = require('../validators/invoice.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validate(listInvoicesQuerySchema, 'query'),
  invoiceController.getInvoices
);
router.get(
  '/export',
  validate(listInvoicesQuerySchema, 'query'),
  invoiceController.exportInvoicesCsv
);
router.get(
  '/:id',
  validate(invoiceIdParamSchema, 'params'),
  invoiceController.getInvoiceById
);

module.exports = router;
