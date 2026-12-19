import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, PlusCircle, Edit3, Trash2, Clock, Users, Heart } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/common/LoadingState';
import EmptyState from '../components/common/EmptyState';
import { resolveRecipeImage, cloudinaryOptimized, handleRecipeImageError } from '../utils/recipeImages';

const MyRecipesPage = () => {
  const { showToast } = useToast();
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMyRecipes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/recipes/my');
      setRecipes(res.data.recipes || []);
    } catch (err) {
      console.error('Failed to load personal recipes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRecipes();
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      await api.delete(`/recipes/${id}`);
      setRecipes((prev) => prev.filter((r) => r._id !== id));
      showToast('Recipe deleted successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete recipe. Please try again.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 w-full">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-culinary-700 bg-culinary-50 px-3 py-1 rounded-full mb-1">
            <ChefHat className="w-4 h-4" />
            <span>My Creations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            My Recipes ({recipes.length})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage, update, and review the personal recipes you have submitted to Culinary Compass.
          </p>
        </div>

        <Link
          to="/create-recipe"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Recipe</span>
        </Link>
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingState message="Fetching your custom recipes..." />
      ) : recipes.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title="You haven't authored any recipes yet"
          description="Have a favorite dish you want to save or share with the community? Create your first recipe now!"
          actionLabel="+ Create First Recipe"
          onAction={() => (window.location.href = '/create-recipe')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <div
              key={recipe._id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={cloudinaryOptimized(resolveRecipeImage(recipe.image), 600)}
                    alt={recipe.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={handleRecipeImageError}
                  />
                  <div className="absolute top-3 left-3">
                    <span className="text-xs font-semibold px-2.5 py-1 bg-white/95 backdrop-blur-md text-navy-900 rounded-lg shadow-sm">
                      {recipe.category}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md shadow-sm ${
                        recipe.status === 'public'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {recipe.status}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {recipe.cookingTime}m
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                      {recipe.likes?.length || 0}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-navy-900 line-clamp-1">
                    <Link to={`/recipe/${recipe._id}`}>{recipe.title}</Link>
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2">{recipe.description}</p>
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/recipe/${recipe._id}`}
                  className="text-xs font-bold text-culinary-600 hover:text-culinary-700 hover:underline"
                >
                  View Details →
                </Link>

                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/edit-recipe/${recipe._id}`}
                    className="p-2.5 sm:p-2 text-slate-600 hover:text-navy-900 hover:bg-white rounded-xl transition"
                    title="Edit recipe"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(recipe._id, recipe.title)}
                    className="p-2.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-white rounded-xl transition"
                    title="Delete recipe"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyRecipesPage;
