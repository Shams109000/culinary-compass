import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, Plus, Trash2, Download } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useKitchen } from '../context/KitchenContext';
import { useToast } from '../context/ToastContext';
import { exportShoppingListToPdf } from '../utils/shoppingListPdf';
import ShoppingItemRow from '../components/shopping/ShoppingItemRow';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';

const COMMON_UNITS = ['pieces', 'grams', 'kg', 'ml', 'liters', 'tbsp', 'tsp', 'cup', 'slices', 'cloves', 'bunch'];

const ShoppingListPage = () => {
  const { user } = useAuth();
  const { refreshKitchenStats } = useKitchen();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Quick add form state
  const [ingredient, setIngredient] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('pieces');
  const [adding, setAdding] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/shopping-list');
      setItems(res.data.items || []);
    } catch (err) {
      console.error('Failed to load shopping list:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!ingredient.trim()) return;

    try {
      setAdding(true);
      const res = await api.post('/shopping-list', {
        ingredient: ingredient.trim(),
        quantity: Number(quantity) || 1,
        unit,
      });
      showToast(res.data.message || 'Item added successfully!', 'success');
      setIngredient('');
      setQuantity(1);
      fetchList();
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to add item', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleToggleCompleted = async (id, completed) => {
    try {
      await api.put(`/shopping-list/${id}`, { completed });
      setItems((prev) =>
        prev.map((i) => (i._id === id ? { ...i, completed } : i))
      );
      showToast('Shopping list updated successfully!', 'success');
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to update status', 'error');
      fetchList();
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await api.delete(`/shopping-list/${id}`);
      setItems((prev) => prev.filter((i) => i._id !== id));
      showToast('Item removed successfully!', 'info');
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to delete item', 'error');
    }
  };

  const handleClearCompleted = async () => {
    const completedCount = items.filter((i) => i.completed).length;
    if (completedCount === 0) {
      showToast('No completed items to clear', 'info');
      return;
    }

    try {
      const res = await api.delete('/shopping-list/completed/clear');
      setItems((prev) => prev.filter((i) => !i.completed));
      showToast(res.data.message || 'Cleared completed items', 'success');
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to clear items', 'error');
    }
  };

  const handleDownloadPdf = () => {
    if (!items || items.length === 0) {
      showToast('Your shopping list is empty. Add some ingredients first.', 'warning');
      return;
    }

    try {
      setDownloadingPdf(true);
      exportShoppingListToPdf(items, user?.name || '');
      showToast('Shopping list PDF downloaded successfully!', 'success');
    } catch (err) {
      console.error('Shopping list PDF generation failed:', err);
      showToast('Failed to generate shopping list PDF. Please try again.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const pendingItems = items.filter((i) => !i.completed);
  const completedItems = items.filter((i) => i.completed);

  return (
    <div className="space-y-6">
      {/* Quick Add Bar */}
      <form
        onSubmit={handleAddItem}
        className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-soft flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <input
            type="text"
            required
            value={ingredient}
            onChange={(e) => setIngredient(e.target.value)}
            placeholder="Add grocery item (e.g. Olive Oil, Garlic)..."
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="number"
            min="0.1"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-20 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-center focus:bg-white focus:outline-none focus:border-culinary-500 transition"
          />

          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="flex-1 sm:flex-initial min-w-[90px] px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
          >
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={adding}
            className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-xs shadow-soft transition active:scale-95 flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{adding ? 'Adding...' : 'Add Item'}</span>
          </button>
        </div>
      </form>

      {/* Header with Download PDF and Clear Completed actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 pt-2">
        <span>
          <strong className="text-navy-900">{pendingItems.length}</strong> items remaining
          {completedItems.length > 0 && ` • ${completedItems.length} checked off`}
        </span>

        <div className="flex items-center gap-3 flex-wrap">
          {completedItems.length > 0 && (
            <button
              type="button"
              onClick={handleClearCompleted}
              className="font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Completed ({completedItems.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={loading || downloadingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow-soft transition active:scale-95 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      {/* Items Section */}
      {loading ? (
        <LoadingState message="Loading your shopping list..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your Shopping List is Empty"
          description="Missing ingredients from recipes will automatically show up here with 1-click batch additions!"
        />
      ) : (
        <div className="space-y-3">
          {/* Pending items */}
          {pendingItems.map((item) => (
            <ShoppingItemRow
              key={item._id}
              item={item}
              onToggle={handleToggleCompleted}
              onDelete={handleDeleteItem}
            />
          ))}

          {/* Completed items header if any */}
          {completedItems.length > 0 && (
            <div className="pt-6 space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Completed Items
              </span>
              {completedItems.map((item) => (
                <ShoppingItemRow
                  key={item._id}
                  item={item}
                  onToggle={handleToggleCompleted}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ShoppingListPage;
