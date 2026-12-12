import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const KitchenContext = createContext(null);

export const KitchenProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [pantryCount, setPantryCount] = useState(0);
  const [shoppingCount, setShoppingCount] = useState(0);
  const [expiringCount, setExpiringCount] = useState(0);
  const [loadingStats, setLoadingStats] = useState(false);

  const refreshKitchenStats = useCallback(async () => {
    if (!isAuthenticated) {
      setPantryCount(0);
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

      setPantryCount(pantryRes.data.count || 0);
      // Count pending shopping items
      const pendingShopping = (shoppingRes.data.items || []).filter((i) => !i.completed).length;
      setShoppingCount(pendingShopping);
      setExpiringCount(expiringRes.data.count || 0);
    } catch (err) {
      console.error('Failed to load kitchen stats:', err.message);
    } finally {
      setLoadingStats(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshKitchenStats();
  }, [refreshKitchenStats]);

  // One-click helper to add missing ingredients to shopping list
  const addMissingIngredients = async (missingIngredients, recipeTitle = '') => {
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
