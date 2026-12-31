const ApiResponse = require('../utils/ApiResponse');
const leadService = require('../services/lead.service');
const { toCsv } = require('../utils/csvBuilder');

const getLeads = async (req, res, next) => {
  try {
    const result = await leadService.listLeads(req.user, req.query);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Leads fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

const exportLeadsCsv = async (req, res, next) => {
  try {
    const items = await leadService.exportLeads(req.user, req.query);
    const csv = toCsv(
      [
        { label: 'Phone', accessor: (r) => r.normalizedPhone },
        { label: 'Student', accessor: (r) => r.studentName || '' },
        { label: 'Email', accessor: (r) => r.email || '' },
        { label: 'Owner', accessor: (r) => r.ownerId?.name || '' },
        { label: 'Source', accessor: (r) => r.source || 'Unknown' },
        { label: 'Program', accessor: (r) => r.program || 'Unknown' },
        { label: 'Location', accessor: (r) => r.location || 'Unknown' },
        { label: 'Expected Value', accessor: (r) => r.expectedValue },
        { label: 'Status', accessor: (r) => r.status },
        {
          label: 'Last Enquiry At',
          accessor: (r) =>
            r.lastEnquiryAt ? new Date(r.lastEnquiryAt).toISOString() : '',
        },
      ],
      items
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="leads-export.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

const getLeadById = async (req, res, next) => {
  try {
    const result = await leadService.getLeadById(req.user, req.params.id);
    return res
      .status(200)
      .json(new ApiResponse(200, result, 'Lead fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getLeads,
  exportLeadsCsv,
  getLeadById,
};
