import React, { useState, useEffect, useCallback } from 'react';
import {
  Refrigerator,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Calendar,
  X,
  Edit2,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useKitchen } from '../context/KitchenContext';
import { useToast } from '../context/ToastContext';
import PantryItemRow from '../components/kitchen/PantryItemRow';
import Modal from '../components/common/Modal';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';

const PANTRY_CATEGORIES = [
  'All',
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Pantry & Grains',
  'Spices & Seasonings',
  'Bakery',
  'Beverages',
  'Other',
];

const COMMON_UNITS = ['pieces', 'grams', 'kg', 'ml', 'liters', 'tbsp', 'tsp', 'cup', 'slices', 'cloves', 'bulb'];

const FridgePage = () => {
  const { refreshKitchenStats } = useKitchen();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    ingredient: '',
    quantity: 1,
    unit: 'pieces',
    category: 'Produce',
    expiryDate: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchPantry = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (category !== 'All') params.append('category', category);

      const res = await api.get(`/pantry?${params.toString()}`);
      setItems(res.data.items || []);
    } catch (err) {
      console.error('Failed to load pantry items:', err);
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    fetchPantry();
  }, [fetchPantry]);

  const handleAdjustQuantity = async (id, delta) => {
    try {
      const res = await api.patch(`/pantry/${id}/adjust`, { delta });
      if (res.data.deleted) {
        setItems((prev) => prev.filter((item) => item._id !== id));
        showToast(res.data.message, 'info');
      } else {
        setItems((prev) =>
          prev.map((item) => (item._id === id ? { ...item, quantity: res.data.item.quantity } : item))
        );
      }
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to adjust quantity', 'error');
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await api.delete(`/pantry/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
      showToast('Ingredient removed from fridge', 'info');
      refreshKitchenStats();
    } catch (err) {
      showToast('Failed to remove item', 'error');
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormData({
      ingredient: '',
      quantity: 1,
      unit: 'pieces',
      category: 'Produce',
      expiryDate: '',
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.ingredient.trim()) {
      showToast('Please specify an ingredient name', 'error');
      return;
    }

    try {
      setSubmitting(true);
      if (editingItem) {
        const res = await api.put(`/pantry/${editingItem._id}`, formData);
        showToast('Ingredient updated', 'success');
      } else {
        const res = await api.post('/pantry', formData);
        showToast(res.data.message || 'Ingredient added to your fridge!', 'success');
      }
      setIsModalOpen(false);
      fetchPantry();
      refreshKitchenStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save ingredient', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your fridge (e.g. egg, cheese)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 shadow-soft"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Add Button */}
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Ingredient</span>
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {PANTRY_CATEGORIES.map((cat) => (
          <button
            key={cat}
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

      {/* List */}
      {loading ? (
        <LoadingState message="Loading your fridge inventory..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Refrigerator}
          title="No ingredients found in this view"
          description="Stock your fridge by adding ingredients you currently have at home!"
          actionLabel="+ Add New Ingredient"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <PantryItemRow
              key={item._id}
              item={item}
              onAdjust={handleAdjustQuantity}
              onDelete={handleDeleteItem}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Ingredient Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Ingredient' : 'Add Ingredient to Fridge'}
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Ingredient Name
            </label>
            <input
              type="text"
              required
              value={formData.ingredient}
              onChange={(e) => setFormData({ ...formData, ingredient: e.target.value })}
              placeholder="e.g. Tomatoes, Cheddar Cheese, Eggs"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Quantity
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
                Unit
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
              >
                {COMMON_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
            >
              {PANTRY_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Expiration Date (Optional)
            </label>
            <input
              type="date"
              value={formData.expiryDate}
              onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Ingredient'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FridgePage;
