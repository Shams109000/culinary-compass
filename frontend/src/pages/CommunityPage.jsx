import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, PlusCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RecipeCard from '../components/recipe/RecipeCard';
import SearchBar from '../components/common/SearchBar';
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

const CommunityPage = () => {
  const { isAuthenticated } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCommunity = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (category !== 'All') params.append('category', category);
        params.append('limit', 100);
        params.append('sort', 'popular');

        const res = await api.get(`/recipes?${params.toString()}`);
        setRecipes(res.data.recipes || []);
      } catch (err) {
        console.error('Error fetching community recipes:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCommunity();
  }, [category]);

  const filteredRecipes = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return recipes;

    return recipes.filter((recipe) => {
      const title = (recipe.title || recipe.name || '').toLowerCase();
      const description = (recipe.description || recipe.content || '').toLowerCase();
      const author = (recipe.user?.name || recipe.user?.username || '').toLowerCase();

      return title.includes(term) || description.includes(term) || author.includes(term);
    });
  }, [recipes, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 w-full">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-culinary-700 bg-culinary-50 px-3 py-1 rounded-full mb-1">
            <ChefHat className="w-4 h-4" />
            <span>Community Kitchen</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Shared Recipes from Food Lovers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Discover and like authentic homemade recipes shared by our passionate community of home cooks.
          </p>
        </div>

        <Link
          to={isAuthenticated ? '/create-recipe' : '/login'}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Submit Your Recipe</span>
        </Link>
      </div>

      {/* Search Bar */}
      <SearchBar
        value={search}
        onChange={setSearch}
        onClear={() => setSearch('')}
        placeholder="Search community posts by recipe title, description, or author..."
        className="w-full"
      />

      {/* Categories Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              category === cat
                ? 'bg-navy-900 text-white shadow-soft'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 bg-white rounded-2xl animate-pulse border border-slate-200"></div>
          ))}
        </div>
      ) : filteredRecipes.length === 0 ? (
        search.trim() ? (
          <EmptyState
            icon={ChefHat}
            title="No community posts found."
            description="No community recipes match your search. Try another title, description, or author name."
            actionLabel="Clear Search"
            onAction={() => setSearch('')}
          />
        ) : (
          <EmptyState
            icon={ChefHat}
            title="No community recipes yet"
            description="Be the first to share a culinary masterpiece with our home cooking community!"
            actionLabel="Create Recipe"
            onAction={() => (window.location.href = '/create-recipe')}
          />
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe) => (
            <RecipeCard key={recipe._id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommunityPage;
