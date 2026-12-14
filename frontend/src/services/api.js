import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('culinary_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: notify AuthContext when an authenticated session expires
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/signup') ||
      requestUrl.includes('/auth/verify-signup-otp') ||
      requestUrl.includes('/auth/resend-signup-otp') ||
      requestUrl.includes('/auth/forgot-password') ||
      requestUrl.includes('/auth/resend-forgot-password-otp') ||
      requestUrl.includes('/auth/verify-forgot-password-otp') ||
      requestUrl.includes('/auth/reset-password') ||
      requestUrl.includes('/auth/me');

    if (error.response && error.response.status === 401 && !isAuthEndpoint) {
      if (localStorage.getItem('culinary_token')) {
        window.dispatchEvent(new CustomEvent('cc:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
