import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Users, Heart, ThumbsUp, Sparkles, Plus, Check } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useKitchen } from '../../context/KitchenContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../common/Badge';
import { resolveRecipeImage, cloudinaryOptimized, handleRecipeImageError } from '../../utils/recipeImages';

const RecipeCard = ({ recipe, showFridgeMatch = false, onFavoriteToggle }) => {
  const { isAuthenticated } = useAuth();
  const { addMissingIngredients } = useKitchen();
  const { showToast } = useToast();

  const [isFavorited, setIsFavorited] = useState(Boolean(recipe.isFavorited));
  const [isFavoriting, setIsFavoriting] = useState(false);
  const [isLiked, setIsLiked] = useState(Boolean(recipe.isLiked));
  const [likesCount, setLikesCount] = useState(recipe.likes?.length || 0);
  const [isLiking, setIsLiking] = useState(false);
  const [isAddingMissing, setIsAddingMissing] = useState(false);

  useEffect(() => {
    setIsFavorited(Boolean(recipe.isFavorited));
  }, [recipe._id, recipe.isFavorited]);

  useEffect(() => {
    setIsLiked(Boolean(recipe.isLiked));
    setLikesCount(recipe.likes?.length || 0);
  }, [recipe._id, recipe.isLiked, recipe.likes]);

  const handleToggleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Please sign in to save favourite recipes', 'info');
      return;
    }

    if (isFavoriting) return;

    try {
      setIsFavoriting(true);
      if (isFavorited) {
        const res = await api.delete(`/recipes/${recipe._id}/favorite`);
        setIsFavorited(false);
        showToast(res.data?.message || 'Recipe removed from favourites.', 'info');
        onFavoriteToggle?.(recipe._id, false);
      } else {
        const res = await api.post(`/recipes/${recipe._id}/favorite`);
        setIsFavorited(true);
        showToast(res.data?.message || 'Recipe added to your favourites!', 'success');
        onFavoriteToggle?.(recipe._id, true);
      }
    } catch (err) {
      console.error('Favourite toggle error:', err);
      showToast(err.response?.data?.message || 'Failed to update favourite status.', 'error');
    } finally {
      setIsFavoriting(false);
    }
  };

  const handleToggleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Please sign in to like recipes', 'info');
      return;
    }

    if (isLiking) return;

    try {
      setIsLiking(true);
      if (isLiked) {
        const res = await api.delete(`/recipes/${recipe._id}/like`);
        setIsLiked(false);
        setLikesCount(res.data.likesCount ?? Math.max(0, likesCount - 1));
        showToast('Recipe like removed.', 'info');
      } else {
        const res = await api.post(`/recipes/${recipe._id}/like`);
        setIsLiked(true);
        setLikesCount(res.data.likesCount ?? likesCount + 1);
        showToast('Recipe liked!', 'success');
      }
    } catch (err) {
      console.error('Like toggle error:', err);
      showToast(err.response?.data?.message || 'Failed to update like status.', 'error');
    } finally {
      setIsLiking(false);
    }
  };

  const handleAddMissing = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!recipe.missingIngredients || recipe.missingIngredients.length === 0) {
      return;
    }

    try {
      setIsAddingMissing(true);
      await addMissingIngredients(recipe.missingIngredients, recipe.title);
    } catch (err) {
      // Error handled inside addMissingIngredients
    } finally {
      setIsAddingMissing(false);
    }
  };

  const getMatchBadgeVariant = (percentage) => {
    if (percentage === 100) return 'success';
    if (percentage >= 65) return 'primary';
    if (percentage >= 40) return 'warning';
    return 'default';
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden flex flex-col group hover:shadow-soft-md transition-shadow"
    >
      {/* Recipe Image Thumbnail */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={cloudinaryOptimized(resolveRecipeImage(recipe.image), 600)}
          alt={recipe.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={handleRecipeImageError}
        />

        {/* Category Pill */}
        <div className="absolute top-3 left-3">
          <span className="text-xs font-semibold px-2.5 py-1 bg-white/95 backdrop-blur-md text-navy-900 rounded-lg shadow-sm">
            {recipe.category}
          </span>
        </div>

        {/* Favourite Heart Button */}
        <button
          type="button"
          onClick={handleToggleFavorite}
          disabled={isFavoriting}
          aria-label={isFavorited ? 'Remove from favourites' : 'Add to favourites'}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition ${
            isFavorited
              ? 'bg-rose-500 text-white shadow-sm'
              : 'bg-white/90 text-slate-600 hover:text-rose-500 hover:bg-white'
          }`}
          title={isFavorited ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
        </button>

        {/* Fridge Match percentage ribbon if applicable */}
        {showFridgeMatch && recipe.matchPercentage !== undefined && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <div
              className={`px-3 py-1 rounded-xl text-xs font-bold backdrop-blur-md shadow-sm flex items-center gap-1.5 ${
                recipe.matchPercentage === 100
                  ? 'bg-emerald-600 text-white'
                  : recipe.matchPercentage >= 60
                  ? 'bg-culinary-600 text-white'
                  : 'bg-navy-900/90 text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {recipe.matchPercentage}% Match ({recipe.matchingCount}/{recipe.totalCount || recipe.ingredients?.length})
              </span>
            </div>
            {recipe.canCookNow && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500 text-white uppercase tracking-wider">
                Ready to cook
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Content Body */}
      <div className="p-5 flex flex-col flex-1">
        {/* Meta row */}
        <div className="flex items-center gap-3 text-xs text-slate-500 mb-2">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {recipe.cookingTime} mins
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
          </span>
          <span>•</span>
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={isLiking}
            className={`inline-flex items-center gap-1 transition hover:text-culinary-600 ${
              isLiked ? 'text-culinary-600 font-bold' : ''
            }`}
            title={isLiked ? 'Unlike recipe' : 'Like recipe'}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-navy-900 line-clamp-1 group-hover:text-culinary-700 transition-colors mb-1.5">
          <Link to={`/recipe/${recipe._id}`}>{recipe.title}</Link>
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
          {recipe.description}
        </p>

        {/* Fridge Match details section */}
        {showFridgeMatch && recipe.missingIngredients && (
          <div className="mt-auto pt-3 border-t border-slate-100 mb-3">
            {recipe.missingIngredients.length === 0 ? (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                <Check className="w-4 h-4" /> You have all ingredients!
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] text-slate-500">
                  <span className="font-semibold text-amber-700">
                    Missing ({recipe.missingIngredients.length}):
                  </span>{' '}
                  {recipe.missingIngredients.map((i) => i.name).slice(0, 3).join(', ')}
                  {recipe.missingIngredients.length > 3 ? ` +${recipe.missingIngredients.length - 3} more` : ''}
                </p>

                {isAuthenticated && (
                  <button
                    onClick={handleAddMissing}
                    disabled={isAddingMissing}
                    className="mt-1 text-xs font-semibold text-culinary-700 hover:text-culinary-800 bg-culinary-50 hover:bg-culinary-100 py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {isAddingMissing ? 'Adding...' : 'Add Missing to Shopping List'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer info: author & detail button */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate max-w-[140px]">
            By {recipe.user?.name ? recipe.user.name.split(' ')[0] : 'Community Chef'}
          </span>
          <Link
            to={`/recipe/${recipe._id}`}
            className="font-semibold text-culinary-600 hover:text-culinary-700 hover:underline"
          >
            View Recipe →
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

export default RecipeCard;
