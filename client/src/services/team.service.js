import api from './api';

export const teamService = {
  getTeams: () => api.get('/teams'),
};
