import axios from 'axios';
import { useAuthStore } from '../stores/useAuthStore';

const getCookie = (name) => {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const csrfToken = useAuthStore.getState().csrfToken || getCookie('csrf_token');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const statusCode = error.response?.status || 500;
    const isAuthCheck = error.config?.url?.includes('/auth/me');

    if (statusCode === 401 && !isAuthCheck) {
      useAuthStore.getState().clearAuth();
    }

    const message =
      error.response?.data?.message || error.message || 'An unexpected error occurred';

    return Promise.reject({
      statusCode,
      message,
      errors: error.response?.data?.errors || [],
    });
  }
);

export default api;
