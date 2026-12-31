import api from './api';

export const analyticsService = {
  query: (payload) => api.post('/analytics/query', payload),
  drilldown: (payload) => api.post('/analytics/drilldown', payload),
};
