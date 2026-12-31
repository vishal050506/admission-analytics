import api from './api';

export const dashboardService = {
  list: () => api.get('/dashboards'),
  getById: (id) => api.get(`/dashboards/${id}`),
  create: (payload) => api.post('/dashboards', payload),
  update: (id, payload) => api.patch(`/dashboards/${id}`, payload),
  remove: (id) => api.delete(`/dashboards/${id}`),
};
