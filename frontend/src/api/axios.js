import axios from 'axios';

/**
 * Resolve API URL so it works both on localhost (web) and when accessed
 * from a mobile/tablet device over LAN Wi-Fi.
 */
export const resolveApiBaseUrl = () => {
  // In Vite dev server, use the same-origin /api proxy so desktop, 127.0.0.1,
  // and LAN mobile/tablet clients share one port with zero CORS/firewall friction.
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

// Attach JWT access token to every outgoing request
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

// Handle 401 token expiration globally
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
