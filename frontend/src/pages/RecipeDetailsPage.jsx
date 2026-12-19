import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Users,
  Heart,
  ThumbsUp,
  Share2,
  Plus,
  Sparkles,
  AlertCircle,
  ChefHat,
  Maximize2,
  X,
  Utensils,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useKitchen } from '../context/KitchenContext';
import { useToast } from '../context/ToastContext';
import LoadingState from '../components/common/LoadingState';
import IngredientChip from '../components/recipe/IngredientChip';
import { DEFAULT_RECIPE_IMAGE, resolveRecipeImage, cloudinaryOptimized } from '../utils/recipeImages';

/**
 * Photo sized to sit beside the recipe details (4:3, same width as its column).
 * Tapping it opens the complete, uncropped photo in a full-screen viewer.
 */
const RecipeImage = ({ src, alt }) => {
  const [url, setUrl] = useState(cloudinaryOptimized(resolveRecipeImage(src), 1200));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setUrl(cloudinaryOptimized(resolveRecipeImage(src), 1200));
  }, [src]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Switch to the fallback once; never loop if the fallback also fails.
  const handleError = () => setUrl((cur) => (cur === DEFAULT_RECIPE_IMAGE ? cur : DEFAULT_RECIPE_IMAGE));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="View full photo"
        className="relative block w-full aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2"
      >
        <img
          src={url}
          alt={alt}
          onError={handleError}
          decoding="async"
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-navy-950/70 px-2 py-1 rounded-lg">
          <Maximize2 className="w-3 h-3" aria-hidden="true" />
          Full photo
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-navy-950/90 flex items-center justify-center p-4"
        >
          <img
            src={url}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full object-contain rounded-xl"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close photo"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </>
  );
};

const RecipeDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addMissingIngredients, refreshKitchenStats } = useKitchen();
  const { showToast } = useToast();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isFavoriting, setIsFavoriting] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);
  const [isAddingAll, setIsAddingAll] = useState(false);
  const [cookingRecipe, setCookingRecipe] = useState(false);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/recipes/${id}`);
        setRecipe(res.data.recipe);
        setIsFavorited(Boolean(res.data.recipe.isFavorited));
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

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to save favourite recipes', 'info');
      return;
    }
    if (isFavoriting) return;

    try {
      setIsFavoriting(true);
      if (isFavorited) {
        const res = await api.delete(`/recipes/${id}/favorite`);
        setIsFavorited(false);
        showToast(res.data?.message || 'Recipe removed from favourites.', 'info');
      } else {
        const res = await api.post(`/recipes/${id}/favorite`);
        setIsFavorited(true);
        showToast(res.data?.message || 'Recipe added to your favourites!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update favourite status.', 'error');
    } finally {
      setIsFavoriting(false);
    }
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to like recipes', 'info');
      return;
    }
    if (isLiking) return;

    try {
      setIsLiking(true);
      if (isLiked) {
        const res = await api.delete(`/recipes/${id}/like`);
        setIsLiked(false);
        setLikesCount(res.data.likesCount ?? Math.max(0, likesCount - 1));
        showToast('Recipe like removed.', 'info');
      } else {
        const res = await api.post(`/recipes/${id}/like`);
        setIsLiked(true);
        setLikesCount(res.data.likesCount ?? likesCount + 1);
        showToast('Recipe liked!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update like status.', 'error');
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

  const handleCookFromPantry = async () => {
    if (!recipe?.ingredients || recipe.ingredients.length === 0) return;

    try {
      setCookingRecipe(true);
      const res = await api.post('/pantry/consume-recipe', {
        ingredients: recipe.ingredients,
      });
      showToast(
        res.data.message,
        res.data.consumed?.length > 0 ? 'success' : 'info'
      );
      const refreshed = await api.get(`/recipes/${id}`);
      setRecipe(refreshed.data.recipe);
      refreshKitchenStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to deduct recipe ingredients.', 'error');
    } finally {
      setCookingRecipe(false);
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
            type="button"
            onClick={handleToggleLike}
            disabled={isLiking}
            title={isLiked ? 'Unlike recipe' : 'Like recipe'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-soft ${
              isLiked
                ? 'bg-culinary-50 border-culinary-200 text-culinary-700'
                : 'bg-white border-slate-200 text-slate-600 hover:text-culinary-600'
            }`}
          >
            <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={isFavoriting}
            aria-label={isFavorited ? 'Remove from favourites' : 'Add to favourites'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-soft ${
              isFavorited
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-white border-slate-200 text-slate-600 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{isFavorited ? 'Favourited' : 'Favourite'}</span>
          </button>
        </div>
      </div>

      {/* Hero Presentation Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-soft-md overflow-hidden">
        {/* Hero: photo beside the key details, same card width as the content below */}
        <div className="p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 border-b border-slate-100">
          <div className="lg:col-span-5">
            <RecipeImage src={recipe.image} alt={recipe.title} />
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <div>
              {recipe.category && (
                <span className="text-xs font-bold px-3 py-1 rounded-lg bg-culinary-50 text-culinary-700 border border-culinary-200 inline-block mb-3">
                  {recipe.category}
                </span>
              )}
              <h1 className="text-2xl sm:text-4xl font-extrabold text-navy-950 tracking-tight">
                {recipe.title}
              </h1>
            </div>

            {recipe.description && (
              <p className="text-base text-slate-700 leading-relaxed">{recipe.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-4 border-t border-slate-100 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-culinary-600" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Cooking Time</span>
                  <span className="font-bold text-navy-900">{recipe.cookingTime} Minutes</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-culinary-600" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Servings</span>
                  <span className="font-bold text-navy-900">{recipe.servings} People</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-culinary-600" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Created By</span>
                  <span className="font-bold text-navy-900">{recipe.user?.name || 'Community Chef'}</span>
                </div>
              </div>
            </div>

            {/* Fridge Matching Score Banner */}
            {recipe.matchPercentage !== undefined && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 self-start bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl">
                  <Sparkles className="w-5 h-5 text-culinary-600" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Fridge Compatibility</span>
                    <span className="text-xs font-extrabold text-culinary-700">
                      {recipe.matchPercentage}% Match ({recipe.matchingCount}/{recipe.totalCount} items)
                    </span>
                  </div>
                </div>

                {isAuthenticated && recipe.matchingCount > 0 && (
                  <button
                    type="button"
                    onClick={handleCookFromPantry}
                    disabled={cookingRecipe}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition active:scale-95 disabled:opacity-60"
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>{cookingRecipe ? 'Updating Pantry...' : 'Mark as Cooked (Use Pantry)'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Two-column layout: Ingredients & Instructions */}
        <div className="p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Ingredients */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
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