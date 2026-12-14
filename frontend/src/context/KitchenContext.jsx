import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const KitchenContext = createContext(null);

export const KitchenProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [pantryCount, setPantryCount] = useState(0);
  const [pantrySummary, setPantrySummary] = useState({
    totalBatches: 0,
    totalIngredients: 0,
    freshBatches: 0,
    expiringSoonBatches: 0,
    expiringTodayBatches: 0,
    expiredBatches: 0,
  });
  const [shoppingCount, setShoppingCount] = useState(0);
  const [expiringCount, setExpiringCount] = useState(0);
  const [loadingStats, setLoadingStats] = useState(false);

  const notifyExpiryAlertsOnce = useCallback(
    (expiringBatches = [], summary = {}) => {
      if (!user?._id || !Array.isArray(expiringBatches) || expiringBatches.length === 0) {
        return;
      }

      const alertSignature = expiringBatches
        .map((b) => `${b._id}:${b.expiryStatus}:${b.daysLeft}`)
        .join('|');
      const storageKey = `cc_expiry_alerted_${user._id}`;

      try {
        if (sessionStorage.getItem(storageKey) === alertSignature) {
          return;
        }
        sessionStorage.setItem(storageKey, alertSignature);
      } catch {
        // Ignore storage errors in restricted environments
      }

      const expiredList = expiringBatches.filter((b) => b.expiryStatus === 'expired');
      const todayList = expiringBatches.filter((b) => b.daysLeft === 0);
      const soonList = expiringBatches.filter(
        (b) => b.expiryStatus === 'expiring-soon' && b.daysLeft > 0
      );

      if (expiredList.length > 0) {
        showToast(
          `${expiredList.length} pantry batch${expiredList.length > 1 ? 'es have' : ' has'} expired (${expiredList[0].ingredient}).`,
          'error',
          4000
        );
      } else if (todayList.length > 0) {
        showToast(
          `${todayList.length} batch${todayList.length > 1 ? 'es expire' : ' expires'} today: ${todayList[0].ingredient}!`,
          'warning',
          4000
        );
      } else if (soonList.length > 0 || summary.expiringSoonBatches > 0) {
        const count = soonList.length || summary.expiringSoonBatches;
        showToast(
          `${count} pantry batch${count > 1 ? 'es are' : ' is'} expiring within 3 days.`,
          'warning',
          3500
        );
      }
    },
    [user?._id, showToast]
  );

  const refreshKitchenStats = useCallback(async () => {
    if (!isAuthenticated) {
      setPantryCount(0);
      setPantrySummary({
        totalBatches: 0,
        totalIngredients: 0,
        freshBatches: 0,
        expiringSoonBatches: 0,
        expiringTodayBatches: 0,
        expiredBatches: 0,
      });
      setShoppingCount(0);
      setExpiringCount(0);
      return;
    }

    try {
      setLoadingStats(true);
      const [pantryRes, shoppingRes, expiringRes] = await Promise.all([
        api.get('/pantry'),
        api.get('/shopping-list'),
        api.get('/pantry/expiring'),
      ]);

      const summary = pantryRes.data.summary || {
        totalBatches: pantryRes.data.count || 0,
        totalIngredients: (pantryRes.data.groupedIngredients || []).length,
        freshBatches: 0,
        expiringSoonBatches: 0,
        expiringTodayBatches: 0,
        expiredBatches: 0,
      };

      setPantryCount(summary.totalBatches ?? (pantryRes.data.count || 0));
      setPantrySummary(summary);

      const pendingShopping = (shoppingRes.data.items || []).filter((i) => !i.completed).length;
      setShoppingCount(pendingShopping);
      setExpiringCount(expiringRes.data.count || 0);

      notifyExpiryAlertsOnce(expiringRes.data.items || [], summary);
    } catch (err) {
      console.error('Failed to load kitchen stats:', err.message);
    } finally {
      setLoadingStats(false);
    }
  }, [isAuthenticated, notifyExpiryAlertsOnce]);

  useEffect(() => {
    refreshKitchenStats();
  }, [refreshKitchenStats]);

  // One-click helper to add missing ingredients to shopping list
  const addMissingIngredients = async (missingIngredients) => {
    if (!missingIngredients || missingIngredients.length === 0) {
      showToast('No missing ingredients to add', 'info');
      return;
    }

    try {
      const res = await api.post('/shopping-list/batch', { items: missingIngredients });
      showToast(
        `Added ${res.data.count} missing ingredient${res.data.count > 1 ? 's' : ''} to your Shopping List!`,
        'success'
      );
      await refreshKitchenStats();
      return res.data;
    } catch (err) {
      console.error('Batch add error:', err);
      showToast(err.response?.data?.message || 'Failed to add items to shopping list', 'error');
      throw err;
    }
  };

  return (
    <KitchenContext.Provider
      value={{
        pantryCount,
        pantrySummary,
        shoppingCount,
        expiringCount,
        loadingStats,
        refreshKitchenStats,
        addMissingIngredients,
      }}
    >
      {children}
    </KitchenContext.Provider>
  );
};

export const useKitchen = () => {
  const context = useContext(KitchenContext);
  if (!context) {
    throw new Error('useKitchen must be used within a KitchenProvider');
  }
  return context;
};
