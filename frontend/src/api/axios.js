import axios from 'axios';

export const resolveApiBaseUrl = () => {

  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return '/api';
  }
  const envUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1' && envUrl.includes('localhost')) {
      return envUrl.replace('localhost', host);
    }
  }
  return envUrl;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('am_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (
        currentPath !== '/login' &&
        currentPath !== '/register' &&
        !currentPath.startsWith('/forgot-password')
      ) {
        localStorage.removeItem('am_token');
        localStorage.removeItem('am_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
