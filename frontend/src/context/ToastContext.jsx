import React, { createContext, useContext, useCallback, useRef, useMemo } from 'react';
import { toast } from 'react-toastify';

const ToastContext = createContext(null);

const DEFAULT_DURATION = 3000;

export const ToastProvider = ({ children }) => {
  const lastToastRef = useRef({ key: '', time: 0 });

  const showToast = useCallback((message, type = 'success', duration = DEFAULT_DURATION) => {
    if (!message) return;

    const now = Date.now();
    const normalizedType = ['success', 'error', 'warning', 'info'].includes(type) ? type : 'info';
    const dedupeKey = `${normalizedType}:${message}`;

    // Prevent duplicate identical toasts triggered rapidly back-to-back
    if (lastToastRef.current.key === dedupeKey && now - lastToastRef.current.time < 600) {
      return;
    }
    lastToastRef.current = { key: dedupeKey, time: now };

    const toastId = dedupeKey;
    const options = {
      toastId,
      autoClose: duration,
      position: 'top-right',
      closeButton: true,
    };

    if (toast.isActive(toastId)) {
      toast.update(toastId, {
        render: message,
        type: normalizedType,
        autoClose: duration,
      });
      return;
    }

    toast[normalizedType](message, options);
  }, []);

  const toastHelpers = useMemo(
    () => ({
      showToast,
      success: (msg, duration) => showToast(msg, 'success', duration),
      error: (msg, duration) => showToast(msg, 'error', duration),
      warning: (msg, duration) => showToast(msg, 'warning', duration),
      info: (msg, duration) => showToast(msg, 'info', duration),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={toastHelpers}>
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
