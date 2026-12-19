import React, { useState, useEffect, useCallback } from 'react';
import {
  Refrigerator,
  Plus,
  Search,
  X,
  RotateCcw,
  Utensils,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useKitchen } from '../context/KitchenContext';
import { useToast } from '../context/ToastContext';
import PantryGroupCard from '../components/kitchen/PantryGroupCard';
import Modal from '../components/common/Modal';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import {
  PANTRY_CATEGORIES,
  COMMON_UNITS,
  STORAGE_OPTIONS,
  toLocalDateKey,
  formatCalendarDate,
  calculateSuggestedExpiry,
} from '../utils/expirySuggestions';

const FILTER_CATEGORIES = ['All', ...PANTRY_CATEGORIES];

const FridgePage = () => {
  const { refreshKitchenStats } = useKitchen();
  const { showToast } = useToast();

  const [groupedIngredients, setGroupedIngredients] = useState([]);
  const [summary, setSummary] = useState({
    totalBatches: 0,
    totalIngredients: 0,
    freshBatches: 0,
    expiringSoonBatches: 0,
    expiredBatches: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  // Add / Edit Batch Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isExpiryManual, setIsExpiryManual] = useState(false);
  const [isCategoryManual, setIsCategoryManual] = useState(false);
  const [formData, setFormData] = useState({
    ingredient: '',
    quantity: 1,
    unit: 'pieces',
    category: 'Vegetables',
    storageType: 'refrigerated',
    isOpened: false,
    addedDate: toLocalDateKey(new Date()),
    expiryDate: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Consume Modal states
  const [consumeGroup, setConsumeGroup] = useState(null);
  const [consumeQty, setConsumeQty] = useState(1);
  const [consumeUnit, setConsumeUnit] = useState('pieces');
  const [consuming, setConsuming] = useState(false);

  // Remove All Modal states
  const [isRemoveAllModalOpen, setIsRemoveAllModalOpen] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const fetchPantry = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (category !== 'All') params.append('category', category);

      const res = await api.get(`/pantry?${params.toString()}`);
      setGroupedIngredients(res.data.groupedIngredients || []);
      if (res.data.summary) {
        setSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Failed to load pantry items:', err);
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    fetchPantry();
  }, [fetchPantry]);

  const handleAdjustBatch = async (batchId, delta) => {
    try {
      const res = await api.patch(`/pantry/${batchId}/adjust`, { delta });
      if (res.data.deleted) {
        showToast(res.data.message || 'Batch depleted.', 'info');
      } else {
        showToast('Batch quantity updated successfully!', 'success');
      }
      await fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update batch quantity.', 'error');
    }
  };

  const handleDeleteBatch = async (batchId) => {
    try {
      await api.delete(`/pantry/${batchId}`);
      showToast('Batch removed from your pantry.', 'success');
      await fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove batch.', 'error');
    }
  };

  const handleOpenAddModal = () => {
    const todayKey = toLocalDateKey(new Date());
    const initialSuggestion = calculateSuggestedExpiry({
      ingredient: '',
      category: 'Vegetables',
      storageType: 'refrigerated',
      isOpened: false,
      addedDate: todayKey,
    });

    setEditingItem(null);
    setIsExpiryManual(false);
    setIsCategoryManual(false);
    setFormData({
      ingredient: '',
      quantity: 1,
      unit: 'pieces',
      category: 'Vegetables',
      storageType: 'refrigerated',
      isOpened: false,
      addedDate: todayKey,
      expiryDate: initialSuggestion.expiryDateKey,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (batch) => {
    setEditingItem(batch);
    // Preserve the existing batch's expiry date unless the user explicitly edits or resets it
    setIsExpiryManual(true);
    setIsCategoryManual(true);
    setFormData({
      ingredient: batch.ingredient || '',
      quantity: batch.quantity || 1,
      unit: batch.unit || 'pieces',
      category: batch.category || 'Other',
      storageType: batch.storageType || 'refrigerated',
      isOpened: Boolean(batch.isOpened),
      addedDate: batch.addedDate || toLocalDateKey(batch.createdAt || new Date()),
      expiryDate: batch.expiryDateKey || (batch.expiryDate ? toLocalDateKey(batch.expiryDate) : ''),
    });
    setIsModalOpen(true);
  };

  // Recalculates category (if not manual) and suggested expiry date (if not manual)
  const updateFormWithSuggestions = (patch, { allowCategoryInfer = false } = {}) => {
    setFormData((prev) => {
      const next = { ...prev, ...patch };

      if (allowCategoryInfer && !isCategoryManual && !editingItem) {
        const preview = calculateSuggestedExpiry({
          ingredient: next.ingredient,
          category: next.category,
          storageType: next.storageType,
          isOpened: next.isOpened,
          addedDate: next.addedDate,
        });
        if (preview.inferredCategory) {
          next.category = preview.inferredCategory;
        }
      }

      if (!isExpiryManual) {
        const suggestion = calculateSuggestedExpiry({
          ingredient: next.ingredient,
          category: next.category,
          storageType: next.storageType,
          isOpened: next.isOpened,
          addedDate: next.addedDate,
        });
        next.expiryDate = suggestion.expiryDateKey;
      }

      return next;
    });
  };

  const handleResetToSuggestedExpiry = () => {
    setIsExpiryManual(false);
    setFormData((prev) => {
      const suggestion = calculateSuggestedExpiry({
        ingredient: prev.ingredient,
        category: prev.category,
        storageType: prev.storageType,
        isOpened: prev.isOpened,
        addedDate: prev.addedDate,
      });
      return { ...prev, expiryDate: suggestion.expiryDateKey };
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.ingredient.trim()) {
      showToast('Please specify an ingredient name.', 'warning');
      return;
    }

    if (Number(formData.quantity) <= 0) {
      showToast('Quantity must be greater than zero.', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        await api.put(`/pantry/${editingItem._id}`, formData);
        showToast('Batch updated successfully!', 'success');
      } else {
        const res = await api.post('/pantry', formData);
        if (res.data.merged) {
          showToast(res.data.message, 'info');
        } else {
          showToast('Ingredient batch added to your pantry successfully!', 'success');
        }
      }
      setIsModalOpen(false);
      await fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to save ingredient batch. Please try again.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenConsumeModal = (group) => {
    const defaultUnit = group.totalsByUnit[0]?.unit || 'pieces';
    setConsumeGroup(group);
    setConsumeUnit(defaultUnit);
    setConsumeQty(1);
  };

  const handleConsumeSubmit = async (e) => {
    e.preventDefault();
    if (!consumeGroup) return;

    const qty = Number(consumeQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      showToast('Please enter a valid quantity to consume.', 'warning');
      return;
    }

    try {
      setConsuming(true);
      const res = await api.post('/pantry/consume', {
        ingredient: consumeGroup.ingredient,
        quantity: qty,
        unit: consumeUnit,
      });

      const hasDepleted = res.data.depletedBatches && res.data.depletedBatches.length > 0;
      showToast(res.data.message, hasDepleted ? 'info' : 'success');
      setConsumeGroup(null);
      await fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Unable to consume ingredient.',
        'error'
      );
    } finally {
      setConsuming(false);
    }
  };

  const handleConfirmRemoveAll = async () => {
    if (clearingAll || summary.totalBatches === 0) return;

    try {
      setClearingAll(true);
      const res = await api.delete('/pantry');
      setIsRemoveAllModalOpen(false);
      showToast(
        res.data?.message || 'All pantry ingredients have been removed successfully.',
        'success'
      );
      await fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to remove pantry ingredients. Please try again.',
        'error'
      );
    } finally {
      setClearingAll(false);
    }
  };

  const categorySelectOptions =
    editingItem && !PANTRY_CATEGORIES.includes(editingItem.category)
      ? [editingItem.category, ...PANTRY_CATEGORIES]
      : PANTRY_CATEGORIES;

  const unitSelectOptions =
    editingItem && editingItem.unit && !COMMON_UNITS.includes(editingItem.unit)
      ? [editingItem.unit, ...COMMON_UNITS]
      : COMMON_UNITS;

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your fridge (e.g. egg, milk, spinach)..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 shadow-soft"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear fridge search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsRemoveAllModalOpen(true)}
            disabled={summary.totalBatches === 0 || clearingAll}
            title={
              summary.totalBatches === 0
                ? 'Your pantry is already empty'
                : 'Remove all ingredients from your pantry'
            }
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2.5 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold shadow-soft transition active:scale-95 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-rose-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove All</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Ingredient</span>
          </button>
        </div>
      </div>

      {/* Batch Expiry Summary Bar */}
      {summary.totalBatches > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-soft flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-navy-900 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Active Batches</span>
              <span className="text-base font-extrabold text-navy-900">{summary.totalBatches}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200/70 p-3.5 shadow-soft flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Fresh</span>
              <span className="text-base font-extrabold text-emerald-700">{summary.freshBatches}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200/80 p-3.5 shadow-soft flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Expiring Soon</span>
              <span className="text-base font-extrabold text-amber-700">{summary.expiringSoonBatches}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200/80 p-3.5 shadow-soft flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Expired</span>
              <span className="text-base font-extrabold text-rose-700">{summary.expiredBatches}</span>
            </div>
          </div>
        </div>
      )}

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {FILTER_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              category === cat
                ? 'bg-navy-900 text-white shadow-soft'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grouped Ingredients List */}
      {loading ? (
        <LoadingState message="Loading your pantry batches..." />
      ) : groupedIngredients.length === 0 ? (
        <EmptyState
          icon={Refrigerator}
          title="No ingredients found in this view"
          description="Stock your fridge by adding ingredients—we'll suggest shelf-life expiry dates and manage batches automatically!"
          actionLabel="+ Add New Ingredient"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="space-y-3">
          {groupedIngredients.map((group) => (
            <PantryGroupCard
              key={group.normalizedIngredient}
              group={group}
              onAdjustBatch={handleAdjustBatch}
              onEditBatch={handleOpenEditModal}
              onDeleteBatch={handleDeleteBatch}
              onConsumeIngredient={handleOpenConsumeModal}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Batch Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Ingredient Batch' : 'Add Ingredient Batch to Fridge'}
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Ingredient Name *
            </label>
            <input
              type="text"
              required
              value={formData.ingredient}
              onChange={(e) =>
                updateFormWithSuggestions({ ingredient: e.target.value }, { allowCategoryInfer: true })
              }
              placeholder="e.g. Milk, Eggs, Spinach, Chicken"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min="0.1"
                step="any"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Unit *
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              >
                {unitSelectOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => {
                  setIsCategoryManual(true);
                  updateFormWithSuggestions({ category: e.target.value });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              >
                {categorySelectOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Storage Method
              </label>
              <select
                value={formData.storageType}
                onChange={(e) => updateFormWithSuggestions({ storageType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              >
                {STORAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.isOpened}
                onChange={(e) => updateFormWithSuggestions({ isOpened: e.target.checked })}
                className="w-4 h-4 rounded text-culinary-600 focus:ring-culinary-500 cursor-pointer"
              />
              <span>Product is already opened</span>
            </label>

            {!editingItem && (
              <div className="flex items-center gap-2 text-xs">
                <label className="font-semibold text-slate-600">Added Date:</label>
                <input
                  type="date"
                  value={formData.addedDate}
                  onChange={(e) => updateFormWithSuggestions({ addedDate: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:outline-none focus:border-culinary-500"
                />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Expiry Date
              </label>
              {isExpiryManual && (
                <button
                  type="button"
                  onClick={handleResetToSuggestedExpiry}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-culinary-600 hover:text-culinary-700 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Use suggested</span>
                </button>
              )}
            </div>
            <input
              type="date"
              value={formData.expiryDate}
              onChange={(e) => {
                setIsExpiryManual(true);
                setFormData({ ...formData, expiryDate: e.target.value });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Suggested expiry date based on ingredient category. You can change it.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingItem ? 'Update Batch' : 'Save Batch'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Consume Modal */}
      <Modal
        isOpen={Boolean(consumeGroup)}
        onClose={() => setConsumeGroup(null)}
        title={consumeGroup ? `Consume ${consumeGroup.ingredient}` : 'Consume Ingredient'}
      >
        {consumeGroup && (
          <form onSubmit={handleConsumeSubmit} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Ingredients are automatically deducted from the earliest-expiring batch first.
            </p>

            {/* Consumption Order Preview */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 space-y-2 max-h-48 overflow-y-auto">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Consumption Order
              </span>
              {consumeGroup.batches.map((b, i) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-xl border border-slate-200/70"
                >
                  <span className="font-bold text-navy-900">
                    Batch {i + 1}: {b.quantity} {b.unit}
                  </span>
                  <span className="text-slate-500">
                    {b.expiryDateKey ? `Expires ${formatCalendarDate(b.expiryDateKey)}` : 'No expiry'}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Quantity to Use *
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  required
                  value={consumeQty}
                  onChange={(e) => setConsumeQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Unit
                </label>
                <select
                  value={consumeUnit}
                  onChange={(e) => setConsumeUnit(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-culinary-500 transition"
                >
                  {consumeGroup.totalsByUnit.map((t) => (
                    <option key={t.unitNormalized} value={t.unit}>
                      {t.unit} (avail: {t.totalQuantity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConsumeGroup(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={consuming}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>{consuming ? 'Consuming...' : 'Consume'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Remove All Confirmation Modal */}
      <Modal
        isOpen={isRemoveAllModalOpen}
        onClose={() => {
          if (!clearingAll) setIsRemoveAllModalOpen(false);
        }}
        title="Remove All Ingredients?"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-900">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed">
              Are you sure you want to remove all ingredients from your pantry? This action cannot be undone.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={clearingAll}
              onClick={() => setIsRemoveAllModalOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={clearingAll}
              onClick={handleConfirmRemoveAll}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-soft transition active:scale-95 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearingAll ? 'Removing...' : 'Remove All'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default FridgePage;
