export const DATA_SOURCE_OPTIONS = [
  { value: 'leads', label: 'Student Enquiries & Leads' },
  { value: 'invoices', label: 'Payments & Invoices' },
];

export const CHART_TYPE_OPTIONS = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Trend Line' },
  { value: 'pie', label: 'Pie Breakdown' },
  { value: 'kpi', label: 'Summary Number (KPI)' },
];

export const METRICS_BY_SOURCE = {
  leads: [
    { value: 'total_leads', label: 'Total Unique Students', valueType: 'number' },
    { value: 'leads_by_status', label: 'Students by Stage', valueType: 'number' },
    { value: 'leads_by_counsellor', label: 'Students by Counsellor', valueType: 'number' },
    { value: 'leads_by_source', label: 'Students by Channel (Source)', valueType: 'number' },
    { value: 'leads_by_program', label: 'Students by Course', valueType: 'number' },
    { value: 'leads_over_time', label: 'Monthly Enquiry Trend', valueType: 'number' },
  ],
  invoices: [
    { value: 'total_revenue', label: 'Net Revenue Collected', valueType: 'currency' },
    { value: 'revenue_by_counsellor', label: 'Revenue by Counsellor', valueType: 'currency' },
    { value: 'revenue_by_program', label: 'Revenue by Course', valueType: 'currency' },
    { value: 'revenue_over_time', label: 'Monthly Revenue Trend', valueType: 'currency' },
    { value: 'refund_totals', label: 'Total Refunds Issued', valueType: 'currency' },
    { value: 'invoice_counts', label: 'Number of Invoices', valueType: 'number' },
  ],
};

export const DIMENSION_OPTIONS = [
  { value: '', label: 'Overall Total (No Grouping)' },
  { value: 'status', label: 'Stage / Status' },
  { value: 'counsellor', label: 'Counsellor' },
  { value: 'source', label: 'Marketing Channel (Source)' },
  { value: 'program', label: 'Course / Program' },
  { value: 'location', label: 'City / Location' },
  { value: 'businessMonth', label: 'Business Month (Closes 25th)' },
  { value: 'businessDate', label: 'Business Day (7 PM Cutoff)' },
];

export const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'open', label: 'Open' },
  { value: 'admitted', label: 'Admitted' },
  { value: 'lost', label: 'Lost' },
];

export const INVOICE_STATUS_OPTIONS = [
  { value: 'paid', label: 'Paid' },
  { value: 'pending', label: 'Pending' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const getMetricValueType = (dataSource, metric) => {
  const list = METRICS_BY_SOURCE[dataSource] || [];
  return list.find((m) => m.value === metric)?.valueType || 'number';
};
