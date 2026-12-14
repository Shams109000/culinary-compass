import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const token = localStorage.getItem('culinary_token');
    const raw = localStorage.getItem('culinary_user');
    if (!token || !raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('culinary_token') || null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('culinary_token')));

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem('culinary_token');
    localStorage.removeItem('culinary_user');
    delete api.defaults.headers.common.Authorization;
    setToken(null);
    setUser(null);
  }, []);

  // Verify stored JWT on mount without logging out on transient network errors
  useEffect(() => {
    const fetchUser = async () => {
      const storedToken = localStorage.getItem('culinary_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        localStorage.setItem('culinary_user', JSON.stringify(res.data.user));
      } catch (err) {
        console.error('Failed to verify stored session:', err.message);
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          clearAuthStorage();
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [clearAuthStorage]);

  // Listen for session expiration events from Axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthStorage();
    };
    window.addEventListener('cc:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('cc:unauthorized', handleUnauthorized);
  }, [clearAuthStorage]);

  const persistSession = (receivedToken, receivedUser) => {
    localStorage.setItem('culinary_token', receivedToken);
    localStorage.setItem('culinary_user', JSON.stringify(receivedUser));
    api.defaults.headers.common.Authorization = `Bearer ${receivedToken}`;
    setToken(receivedToken);
    setUser(receivedUser);
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', {
      email: String(email || '').trim(),
      password,
    });
    const { token: receivedToken, user: receivedUser } = res.data;
    persistSession(receivedToken, receivedUser);
    return receivedUser;
  };

  const register = async (name, email, password, confirmPassword) => {
    const res = await api.post('/auth/signup', {
      name: String(name || '').trim(),
      email: String(email || '').trim(),
      password,
      confirmPassword,
    });
    return res.data;
  };

  const verifySignupOtp = async (email, otp) => {
    const res = await api.post('/auth/verify-signup-otp', {
      email: String(email || '').trim(),
      otp: String(otp || '').trim(),
    });
    const { token: receivedToken, user: receivedUser } = res.data;
    persistSession(receivedToken, receivedUser);
    return receivedUser;
  };

  const resendSignupOtp = async (email) => {
    const res = await api.post('/auth/resend-signup-otp', {
      email: String(email || '').trim(),
    });
    return res.data;
  };

  const logout = () => {
    clearAuthStorage();
    return true;
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('culinary_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        verifySignupOtp,
        resendSignupOtp,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
