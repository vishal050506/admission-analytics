import api from './api';

const downloadCsvBlob = async (url, params, filename) => {
  const blob = await api.get(url, { params, responseType: 'blob' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
};

export const recordsService = {
  getLeads: (params) => api.get('/leads', { params }),
  getLeadById: (id) => api.get(`/leads/${id}`),
  exportLeadsCsv: (params) =>
    downloadCsvBlob('/leads/export', params, 'leads-export.csv'),
  getInvoices: (params) => api.get('/invoices', { params }),
  getInvoiceById: (id) => api.get(`/invoices/${id}`),
  exportInvoicesCsv: (params) =>
    downloadCsvBlob('/invoices/export', params, 'invoices-export.csv'),
};
