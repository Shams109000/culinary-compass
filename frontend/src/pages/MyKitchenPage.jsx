import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  Refrigerator,
  Filter,
  PlusCircle,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../services/api';
import RecipeCard from '../components/recipe/RecipeCard';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';

const CATEGORIES = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Desserts',
  'Vegetarian',
  'Non-Vegetarian',
  'Healthy',
  'Quick Meals',
];

const MyKitchenPage = () => {
  const [recipes, setRecipes] = useState([]);
  const [pantryEmpty, setPantryEmpty] = useState(false);
  const [totalPantryItems, setTotalPantryItems] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [canCookNowOnly, setCanCookNowOnly] = useState(false);
  const [minMatch, setMinMatch] = useState(0);

  const fetchFridgeRecipes = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== 'All') params.append('category', selectedCategory);
      if (canCookNowOnly) params.append('canCookNow', 'true');
      if (minMatch > 0) params.append('minMatch', minMatch);

      const res = await api.get(`/recipes/from-fridge?${params.toString()}`);
      setRecipes(res.data.recipes || []);
      setPantryEmpty(res.data.pantryEmpty || false);
      setTotalPantryItems(res.data.totalPantryItems || 0);
    } catch (err) {
      console.error('Failed to load fridge recipes:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, canCookNowOnly, minMatch]);

  useEffect(() => {
    fetchFridgeRecipes();
  }, [fetchFridgeRecipes]);

  if (loading) {
    return <LoadingState message="Analyzing your fridge ingredients and calculating matching recipes..." />;
  }

  if (pantryEmpty) {
    return (
      <EmptyState
        icon={Refrigerator}
        title="Your Digital Fridge is Empty"
        description="Add ingredients you currently have at home (e.g., eggs, cheese, tomatoes, pasta) to discover delicious meals you can cook right now!"
        actionLabel="+ Add Ingredients to Fridge"
        onAction={() => (window.location.href = '/my-kitchen/fridge')}
      />
    );
  }

  const readyToCookCount = recipes.filter((r) => r.canCookNow).length;

  return (
    <div className="space-y-6">
      {/* Insight Banner */}
      <div className="bg-gradient-to-r from-culinary-50 via-emerald-50/50 to-white rounded-3xl p-5 sm:p-6 border border-culinary-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-culinary-600" />
            <span className="text-xs font-bold text-culinary-700 uppercase tracking-wide">
              Smart Recipe Discovery
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-navy-900">
            {recipes.length} Recipes Matched from your Fridge
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Based on <span className="font-semibold text-slate-700">{totalPantryItems} ingredients</span> in your pantry inventory.
          </p>
        </div>

        {readyToCookCount > 0 && (
          <div className="bg-emerald-600 text-white px-4 py-2 rounded-2xl text-xs font-bold shadow-sm flex items-center gap-2 self-start sm:self-auto shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            <span>{readyToCookCount} Ready to Cook (0 Missing)</span>
          </div>
        )}
      </div>

      {/* Filter and Switch Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-navy-900 text-white shadow-soft'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Can Cook Now Toggle */}
        <div className="flex items-center gap-3 shrink-0 self-start sm:self-end md:self-auto">
          <label className="inline-flex items-center gap-2 cursor-pointer bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-soft select-none text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={canCookNowOnly}
              onChange={(e) => setCanCookNowOnly(e.target.checked)}
              className="w-4 h-4 rounded text-culinary-600 focus:ring-culinary-500 rounded-sm cursor-pointer"
            />
            <span>Can Cook Now (100% Match)</span>
          </label>
        </div>
      </div>

      {/* Recipe Cards Grid */}
      {recipes.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recipes match these filter criteria"
          description="Try disabling 'Can Cook Now' or selecting a different category to see recipes with only a couple missing ingredients."
          actionLabel="Reset Filters"
          onAction={() => {
            setSelectedCategory('All');
            setCanCookNowOnly(false);
            setMinMatch(0);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe._id} recipe={recipe} showFridgeMatch={true} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyKitchenPage;
