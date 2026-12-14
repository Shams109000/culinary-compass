import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Filter, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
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

const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'All';
  const initialSort = searchParams.get('sort') || 'popular';
  const initialPage = Number(searchParams.get('page')) || 1;

  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSort, setSelectedSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);

  const [recipes, setRecipes] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchRecipes = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (selectedCategory && selectedCategory !== 'All') params.append('category', selectedCategory);
      if (selectedSort) params.append('sort', selectedSort);
      params.append('page', page);
      params.append('limit', 9);

      const res = await api.get(`/recipes?${params.toString()}`);
      setRecipes(res.data.recipes || []);
      setTotalPages(res.data.pages || 1);
      setTotalCount(res.data.total || 0);

      // Update URL
      setSearchParams(params, { replace: true });
    } catch (err) {
      console.error('Failed to load explore recipes:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, selectedSort, page, setSearchParams]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSelectedSort(e.target.value);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Header Banner */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-culinary-50 text-culinary-700 text-xs font-semibold">
          <Compass className="w-3.5 h-3.5" />
          <span>Recipe Catalog</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
          Explore Handcrafted Recipes
        </h1>
        <p className="text-sm text-slate-500 max-w-xl">
          Search our culinary collection by ingredient, meal category, or cuisine type.
        </p>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onClear={handleClearSearch}
          placeholder="Search by title, ingredient (e.g. egg, tomato, pasta)..."
          className="flex-1"
        />

        <div className="flex items-center gap-2 self-stretch sm:self-end md:self-auto">
          <div className="flex items-center gap-1.5 w-full sm:w-auto bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 shadow-soft">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedSort}
              onChange={handleSortChange}
              className="w-full sm:w-auto text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="popular">Most Popular</option>
              <option value="cookingTimeAsc">Fastest (&lt; 20 min)</option>
              <option value="cookingTimeDesc">Slow Cooked</option>
              <option value="title">Alphabetical (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryClick(cat)}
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

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200/80 pb-3">
        <span>
          Showing <strong className="text-navy-900">{recipes.length}</strong> of{' '}
          <strong className="text-navy-900">{totalCount}</strong> recipes
        </span>
        {selectedCategory !== 'All' && (
          <span className="font-semibold text-culinary-700">
            Category: {selectedCategory}
          </span>
        )}
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-80 bg-white rounded-2xl animate-pulse border border-slate-200"
            ></div>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No recipes found"
          description="We couldn't find any recipes matching your search or category filter. Try clearing filters!"
          actionLabel="Clear Filters"
          onAction={() => {
            setSearch('');
            setSelectedCategory('All');
            setPage(1);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe._id} recipe={recipe} />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-xs font-semibold text-slate-700 px-4">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ExplorePage;
