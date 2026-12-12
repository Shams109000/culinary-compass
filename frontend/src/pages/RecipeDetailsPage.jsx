import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Users,
  Heart,
  Share2,
  Check,
  Plus,
  Sparkles,
  AlertCircle,
  ChefHat,
  Calendar,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useKitchen } from '../context/KitchenContext';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/common/LoadingState';
import IngredientChip from '../components/recipe/IngredientChip';

const RecipeDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addMissingIngredients } = useKitchen();
  const { showToast } = useToast();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);
  const [isAddingAll, setIsAddingAll] = useState(false);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/recipes/${id}`);
        setRecipe(res.data.recipe);
        setIsLiked(res.data.recipe.isLiked || false);
        setLikesCount(res.data.recipe.likes?.length || 0);
      } catch (err) {
        console.error('Error fetching recipe:', err);
        showToast('Recipe not found or unavailable', 'error');
        navigate('/explore');
      } finally {
        setLoading(false);
      }
    };
    fetchRecipe();
  }, [id, navigate, showToast]);

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to like recipes', 'info');
      return;
    }
    if (isLiking) return;

    try {
      setIsLiking(true);
      if (isLiked) {
        setIsLiked(false);
        setLikesCount((prev) => Math.max(0, prev - 1));
        await api.delete(`/recipes/${id}/like`);
      } else {
        setIsLiked(true);
        setLikesCount((prev) => prev + 1);
        await api.post(`/recipes/${id}/like`);
      }
    } catch (err) {
      setIsLiked(!isLiked);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Recipe link copied to clipboard!', 'success');
    }
  };

  const handleAddAllMissing = async () => {
    if (!recipe?.missingIngredients || recipe.missingIngredients.length === 0) {
      showToast('You already have all required ingredients!', 'info');
      return;
    }

    try {
      setIsAddingAll(true);
      await addMissingIngredients(recipe.missingIngredients, recipe.title);
    } catch (err) {
      // Error handled in kitchen context
    } finally {
      setIsAddingAll(false);
    }
  };

  const handleAddSingleMissing = async (ing) => {
    try {
      await addMissingIngredients([ing], recipe.title);
    } catch (err) {
      // Error handled
    }
  };

  if (loading) {
    return <LoadingState fullScreen message="Loading recipe details..." />;
  }

  if (!recipe) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-navy-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-soft hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-navy-900 hover:bg-slate-50 transition shadow-soft"
            title="Share recipe link"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleLike}
            disabled={isLiking}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-soft ${
              isLiked
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{likesCount}</span>
          </button>
        </div>
      </div>

      {/* Hero Presentation Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-soft-md overflow-hidden">
        {/* Large Recipe Image */}
        <div className="relative aspect-[21/9] sm:aspect-[2.5/1] overflow-hidden bg-slate-100">
          <img
            src={recipe.image}
            alt={recipe.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src =
                'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent flex items-end p-6 sm:p-8">
            <div>
              <span className="text-xs font-bold px-3 py-1 rounded-lg bg-culinary-500 text-white inline-block mb-2 shadow-sm">
                {recipe.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md">
                {recipe.title}
              </h1>
            </div>
          </div>
        </div>

        {/* Recipe Meta Info Bar */}
        <div className="p-6 sm:p-8 border-b border-slate-100 flex flex-wrap items-center justify-between gap-6 bg-slate-50/50">
          <div className="flex items-center gap-6 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-culinary-600" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Cooking Time
                </span>
                <span className="font-bold text-navy-900">{recipe.cookingTime} Minutes</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-culinary-600" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Servings
                </span>
                <span className="font-bold text-navy-900">{recipe.servings} People</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-culinary-600" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Created By
                </span>
                <span className="font-bold text-navy-900">
                  {recipe.user?.name || 'Community Chef'}
                </span>
              </div>
            </div>
          </div>

          {/* Fridge Matching Score Banner */}
          {recipe.matchPercentage !== undefined && (
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-2xl shadow-soft">
              <Sparkles className="w-5 h-5 text-culinary-600" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Fridge Compatibility
                </span>
                <span className="text-xs font-extrabold text-culinary-700">
                  {recipe.matchPercentage}% Match ({recipe.matchingCount}/{recipe.totalCount} items)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="p-6 sm:p-8 text-sm text-slate-600 leading-relaxed border-b border-slate-100">
          <p className="text-base text-slate-700 font-medium leading-relaxed">
            {recipe.description}
          </p>
        </div>

        {/* Two-column layout: Ingredients & Instructions */}
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Ingredients */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                <span>Ingredients</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {recipe.ingredients?.length || 0}
                </span>
              </h3>

              {/* Batch Add Missing Button */}
              {isAuthenticated && recipe.missingIngredients && recipe.missingIngredients.length > 0 && (
                <button
                  onClick={handleAddAllMissing}
                  disabled={isAddingAll}
                  className="text-xs font-bold text-culinary-700 bg-culinary-50 hover:bg-culinary-100 border border-culinary-200 px-3 py-1.5 rounded-xl transition flex items-center gap-1 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAddingAll ? 'Adding...' : 'Add All Missing'}</span>
                </button>
              )}
            </div>

            {/* Missing Ingredients Warning Banner if applicable */}
            {recipe.missingIngredients && recipe.missingIngredients.length > 0 && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">
                    {recipe.missingIngredients.length} ingredient{recipe.missingIngredients.length > 1 ? 's' : ''} missing:
                  </span>{' '}
                  Add them to your shopping list to make this recipe!
                </div>
              </div>
            )}

            {/* Ingredient List */}
            <div className="space-y-2.5">
              {recipe.ingredients?.map((ing, idx) => {
                const inPantry = recipe.matchingIngredients?.some(
                  (m) => m.name.toLowerCase() === ing.name.toLowerCase()
                );
                const matchedPantry = recipe.matchingIngredients?.find(
                  (m) => m.name.toLowerCase() === ing.name.toLowerCase()
                );

                return (
                  <IngredientChip
                    key={idx}
                    name={ing.name}
                    quantity={ing.quantity}
                    unit={ing.unit}
                    inPantry={inPantry}
                    pantryQuantity={matchedPantry?.pantryQuantity}
                    pantryUnit={matchedPantry?.pantryUnit}
                    onAddClick={
                      !inPantry && isAuthenticated ? () => handleAddSingleMissing(ing) : null
                    }
                  />
                );
              })}
            </div>
          </div>

          {/* Right Column: Step-by-Step Instructions */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <span>Cooking Instructions</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {recipe.instructions?.length || 0} Steps
              </span>
            </h3>

            <div className="space-y-4">
              {recipe.instructions?.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200/70 flex items-start gap-4 hover:bg-slate-50 transition"
                >
                  <div className="w-8 h-8 rounded-xl bg-navy-900 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                    {idx + 1}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed pt-1">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetailsPage;
