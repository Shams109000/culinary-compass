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

// Response interceptor to catch unauthorized responses or format errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If token expired or invalid, clear local auth
      const currentPath = window.location.pathname;
      if (
        currentPath.startsWith('/my-kitchen') ||
        currentPath.startsWith('/dashboard') ||
        currentPath.startsWith('/my-recipes') ||
        currentPath.startsWith('/create-recipe') ||
        currentPath.startsWith('/admin')
      ) {
        localStorage.removeItem('culinary_token');
        localStorage.removeItem('culinary_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
