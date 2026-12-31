import api from './api';

export const userService = {
  getUsers: () => api.get('/users'),
  createUser: (payload) => api.post('/users', payload),
  updateUser: (id, payload) => api.patch(`/users/${id}`, payload),
};
