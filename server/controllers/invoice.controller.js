const ApiResponse = require('../utils/ApiResponse');
const invoiceService = require('../services/invoice.service');
const { toCsv } = require('../utils/csvBuilder');

const getInvoices = async (req, res, next) => {
  try {
    const result = await invoiceService.listInvoices(req.user, req.query);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Invoices fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

const exportInvoicesCsv = async (req, res, next) => {
  try {
    const items = await invoiceService.exportInvoices(req.user, req.query);
    const csv = toCsv(
      [
        { label: 'Lead Phone', accessor: (r) => r.leadId?.normalizedPhone || '' },
        { label: 'Student', accessor: (r) => r.leadId?.studentName || '' },
        { label: 'Email', accessor: (r) => r.leadId?.email || '' },
        { label: 'Program', accessor: (r) => r.leadId?.program || 'Unknown' },
        { label: 'Source', accessor: (r) => r.leadId?.source || 'Unknown' },
        { label: 'Counsellor', accessor: (r) => r.counsellorId?.name || '' },
        { label: 'Amount', accessor: (r) => r.amount },
        { label: 'Status', accessor: (r) => r.status },
        {
          label: 'Paid At',
          accessor: (r) => (r.paidAt ? new Date(r.paidAt).toISOString() : ''),
        },
        {
          label: 'Refunded At',
          accessor: (r) =>
            r.refundedAt ? new Date(r.refundedAt).toISOString() : '',
        },
      ],
      items
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="invoices-export.csv"'
    );
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const result = await invoiceService.getInvoiceById(req.user, req.params.id);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Invoice fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getInvoices,
  exportInvoicesCsv,
  getInvoiceById,
};
