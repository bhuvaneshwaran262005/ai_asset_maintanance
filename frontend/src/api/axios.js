import axios from 'axios';

const PRIVATE_LAN_HOST =
  /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/;

export const resolveApiBaseUrl = () => {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return '/api';
  }

  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      envUrl.startsWith('http://') &&
      !envUrl.includes('localhost') &&
      !envUrl.includes('127.0.0.1')
    ) {
      return envUrl.replace(/^http:\/\//, 'https://');
    }
    return envUrl;
  }

  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if (protocol === 'http:' && PRIVATE_LAN_HOST.test(hostname)) {
      return `http://${hostname}:5000/api`;
    }
    if (hostname.includes('-frontend.')) {
      return `${protocol}//${hostname.replace('-frontend.', '.')}/api`;
    }
  }

  return 'http://localhost:5000/api';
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
