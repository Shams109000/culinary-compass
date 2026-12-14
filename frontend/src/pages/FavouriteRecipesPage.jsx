import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import RecipeCard from '../components/recipe/RecipeCard';
import SearchBar from '../components/common/SearchBar';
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

const FavouriteRecipesPage = () => {
  const { showToast } = useToast();

  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/recipes/favorites');
      setFavorites(res.data.recipes || []);
    } catch (err) {
      console.error('Failed to load favourite recipes:', err);
      showToast(
        err.response?.data?.message || 'Failed to load your favourite recipes.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const handleFavoriteToggle = useCallback((recipeId, nextFavorited) => {
    if (!nextFavorited) {
      setFavorites((prev) => prev.filter((item) => item._id !== recipeId));
    }
  }, []);

  const filteredFavorites = useMemo(() => {
    const term = search.trim().toLowerCase();

    return favorites.filter((recipe) => {
      const matchesCategory =
        selectedCategory === 'All' || recipe.category === selectedCategory;

      if (!matchesCategory) return false;
      if (!term) return true;

      const title = (recipe.title || '').toLowerCase();
      const description = (recipe.description || '').toLowerCase();
      const hasMatchingIngredient = Array.isArray(recipe.ingredients)
        ? recipe.ingredients.some((ing) =>
            (ing.name || '').toLowerCase().includes(term)
          )
        : false;

      return (
        title.includes(term) ||
        description.includes(term) ||
        hasMatchingIngredient
      );
    });
  }, [favorites, search, selectedCategory]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('All');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
            <span>Personal Collection</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            My Favourite Recipes
          </h1>
          <p className="text-sm text-slate-500 max-w-xl">
            Your saved dishes ready whenever you need inspiration in the kitchen.
          </p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-bold transition shrink-0 self-start sm:self-auto"
        >
          <Compass className="w-4 h-4 text-culinary-600" />
          <span>Explore Recipes</span>
        </Link>
      </div>

      {/* Search & Category Filters when recipes exist */}
      {!loading && favorites.length > 0 && (
        <div className="space-y-5">
          <SearchBar
            value={search}
            onChange={setSearch}
            onClear={() => setSearch('')}
            placeholder="Search your favourites by recipe name or ingredient..."
            className="max-w-2xl"
          />

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition active:scale-95 ${
                  selectedCategory === cat
                    ? 'bg-navy-900 text-white shadow-soft'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Area */}
      {loading ? (
        <LoadingState message="Loading your favourite recipes..." />
      ) : favorites.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-8 sm:p-12 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-navy-900 mb-2">
            You haven&apos;t added any favourite recipes yet.
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-6">
            Tap the heart icon on any recipe card or recipe details page to save dishes to your personal favourites.
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white text-sm font-bold shadow-soft transition active:scale-95"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Recipes</span>
          </Link>
        </div>
      ) : filteredFavorites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No matching favourite recipes found"
          description="Try a different recipe name or reset your category filter."
          actionLabel="Clear Search & Filters"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="space-y-4">
          <div className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-navy-900">{filteredFavorites.length}</strong> of{' '}
            <strong className="text-navy-900">{favorites.length}</strong> saved{' '}
            {favorites.length === 1 ? 'recipe' : 'recipes'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFavorites.map((recipe) => (
              <RecipeCard
                key={recipe._id}
                recipe={recipe}
                onFavoriteToggle={handleFavoriteToggle}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FavouriteRecipesPage;
