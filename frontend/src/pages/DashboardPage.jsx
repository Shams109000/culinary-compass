import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Refrigerator,
  Sparkles,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
  ChefHat,
  Calendar,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useKitchen } from '../context/KitchenContext';
import RecipeCard from '../components/recipe/RecipeCard';
import LoadingState from '../components/common/LoadingState';

const DashboardPage = () => {
  const { user } = useAuth();
  const { pantryCount, pantrySummary, shoppingCount, expiringCount } = useKitchen();

  const [loading, setLoading] = useState(true);
  const [fridgeRecipesCount, setFridgeRecipesCount] = useState(0);
  const [topSuggestedRecipes, setTopSuggestedRecipes] = useState([]);
  const [expiringItems, setExpiringItems] = useState([]);
  const [myRecipesCount, setMyRecipesCount] = useState(0);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [fridgeRes, expiringRes, myRecipesRes] = await Promise.all([
          api.get('/recipes/from-fridge'),
          api.get('/pantry/expiring'),
          api.get('/recipes/my'),
        ]);

        const matched = fridgeRes.data.recipes || [];
        setFridgeRecipesCount(matched.length);
        setTopSuggestedRecipes(matched.slice(0, 3));
        setExpiringItems(expiringRes.data.items || []);
        setMyRecipesCount(myRecipesRes.data.count || 0);
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <LoadingState fullScreen message="Assembling your kitchen dashboard..." />;
  }

  const statCards = [
    {
      title: 'Active Batches',
      value: pantrySummary.totalBatches ?? pantryCount,
      desc: `${pantrySummary.totalIngredients || 0} unique ingredients`,
      icon: Refrigerator,
      link: '/my-kitchen/fridge',
      color: 'text-sky-600 bg-sky-50 border-sky-100',
    },
    {
      title: 'Recipes Available',
      value: fridgeRecipesCount,
      desc: 'Cookable with your ingredients',
      icon: Sparkles,
      link: '/my-kitchen',
      color: 'text-culinary-600 bg-culinary-50 border-culinary-100',
    },
    {
      title: 'Shopping Items',
      value: shoppingCount,
      desc: 'Items to buy on next run',
      icon: ShoppingBag,
      link: '/my-kitchen/shopping-list',
      color: 'text-amber-600 bg-amber-50 border-amber-100',
    },
    {
      title: 'Expiring / Expired',
      value: expiringCount,
      desc:
        pantrySummary.expiredBatches > 0
          ? `${pantrySummary.expiredBatches} expired, ${pantrySummary.expiringSoonBatches} soon`
          : 'Use within 3 days',
      icon: AlertTriangle,
      link: '/my-kitchen/fridge',
      color: expiringCount > 0 ? 'text-rose-600 bg-rose-50 border-rose-100' : 'text-slate-600 bg-slate-50 border-slate-100',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 w-full">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-soft">
        <div className="space-y-1">
          <span className="text-xs font-bold text-culinary-600 tracking-wider uppercase">
            Overview
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Welcome back, {user?.name || 'Chef'}! 👋
          </h1>
          <p className="text-sm text-slate-500">
            Here is what is currently cooking in your kitchen today.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          <Link
            to="/my-kitchen"
            className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-xs shadow-soft transition active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Cook from Fridge</span>
          </Link>
          <Link
            to="/create-recipe"
            className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 text-slate-500" />
            <span>Add Recipe</span>
          </Link>
        </div>
      </div>

      {/* Real Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.link}
              className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft hover:shadow-soft-md transition flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {card.title}
                </span>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div>
                <div className="text-3xl font-black text-navy-900 tracking-tight mb-1">
                  {card.value}
                </div>
                <p className="text-xs text-slate-500 group-hover:text-culinary-600 transition-colors flex items-center justify-between">
                  <span>{card.desc}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Batch Expiry Summary Strip */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-navy-900">Pantry Batch Expiry Summary</h3>
          <p className="text-xs text-slate-500">
            Real-time health of all active ingredient batches in your kitchen
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-navy-900">
            Total Batches: {pantrySummary.totalBatches ?? pantryCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            Fresh: {pantrySummary.freshBatches || 0}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
            Expiring Soon: {pantrySummary.expiringSoonBatches || 0}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            Expired: {pantrySummary.expiredBatches || 0}
          </span>
        </div>
      </div>

      {/* Expiring Soon Alert section if items exist */}
      {expiringItems.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <h3 className="text-base font-bold text-amber-950">
                Batches Expiring Soon or Expired ({expiringItems.length})
              </h3>
            </div>
            <Link
              to="/my-kitchen/fridge"
              className="text-xs font-bold text-amber-800 hover:underline shrink-0"
            >
              Manage Fridge →
            </Link>
          </div>

          <p className="text-xs text-amber-800/80 leading-relaxed">
            Use earliest-expiring batches first to eliminate food waste!
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {expiringItems.map((item) => (
              <span
                key={item._id}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border text-xs font-bold shadow-soft ${
                  item.expiryStatus === 'expired'
                    ? 'border-rose-300 text-rose-800'
                    : 'border-amber-200 text-amber-900'
                }`}
              >
                <span>{item.ingredient}</span>
                <span className="font-medium opacity-75">
                  ({item.quantity} {item.unit}) • {item.expiryLabel}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top Recipe Suggestions matching Fridge */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-navy-900 tracking-tight">
              Top Recipes for Your Fridge
            </h2>
            <p className="text-xs text-slate-500">
              Matched from your {pantryCount} inventory ingredients
            </p>
          </div>

          <Link
            to="/my-kitchen"
            className="text-xs font-bold text-culinary-600 hover:text-culinary-700 hover:underline flex items-center gap-1 shrink-0"
          >
            <span>View all ({fridgeRecipesCount})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {topSuggestedRecipes.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
            <Refrigerator className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="text-sm font-bold text-navy-900">No matching recipes found yet</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Add staple ingredients like tomatoes, eggs, cheese, pasta, or onions to your fridge to unlock instant recipes!
            </p>
            <Link
              to="/my-kitchen/fridge"
              className="inline-block text-xs font-bold text-culinary-600 hover:underline"
            >
              + Add Ingredients to Fridge
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {topSuggestedRecipes.map((recipe) => (
              <RecipeCard key={recipe._id} recipe={recipe} showFridgeMatch={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
