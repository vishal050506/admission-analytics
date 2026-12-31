export const DATA_SOURCE_OPTIONS = [
  { value: 'leads', label: 'Leads' },
  { value: 'invoices', label: 'Invoices' },
];

export const CHART_TYPE_OPTIONS = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'kpi', label: 'KPI Card' },
];

export const METRICS_BY_SOURCE = {
  leads: [
    { value: 'total_leads', label: 'Total Unique Leads', valueType: 'number' },
    { value: 'leads_by_status', label: 'Leads by Status', valueType: 'number' },
    { value: 'leads_by_counsellor', label: 'Leads by Counsellor', valueType: 'number' },
    { value: 'leads_by_source', label: 'Leads by Source', valueType: 'number' },
    { value: 'leads_by_program', label: 'Leads by Program', valueType: 'number' },
    { value: 'leads_over_time', label: 'Leads Over Time', valueType: 'number' },
  ],
  invoices: [
    { value: 'total_revenue', label: 'Total Collected Revenue', valueType: 'currency' },
    { value: 'revenue_by_counsellor', label: 'Revenue by Counsellor', valueType: 'currency' },
    { value: 'revenue_by_program', label: 'Revenue by Program', valueType: 'currency' },
    { value: 'revenue_over_time', label: 'Revenue Over Time', valueType: 'currency' },
    { value: 'refund_totals', label: 'Refund Totals', valueType: 'currency' },
    { value: 'invoice_counts', label: 'Invoice Counts', valueType: 'number' },
  ],
};

export const DIMENSION_OPTIONS = [
  { value: '', label: 'None (Scalar / Default)' },
  { value: 'status', label: 'Status' },
  { value: 'counsellor', label: 'Counsellor' },
  { value: 'source', label: 'Source' },
  { value: 'program', label: 'Program' },
  { value: 'location', label: 'Location' },
  { value: 'businessMonth', label: 'Business Month (26th–25th)' },
  { value: 'businessDate', label: 'Business Date (7 PM Cutoff)' },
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
