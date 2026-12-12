import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Compass,
  Sparkles,
  Refrigerator,
  ShoppingBag,
  ChefHat,
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  TrendingUp,
} from 'lucide-react';
import api from '../services/api';
import RecipeCard from '../components/recipe/RecipeCard';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [featuredRecipes, setFeaturedRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await api.get('/recipes?limit=6&sort=popular');
        setFeaturedRecipes(res.data.recipes || []);
      } catch (err) {
        console.error('Failed to load featured recipes:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const features = [
    {
      icon: Refrigerator,
      title: 'Digital Fridge Inventory',
      desc: 'Keep an exact count of fresh produce, pantry staples, and track expiration dates effortlessly.',
      color: 'text-sky-600 bg-sky-50',
    },
    {
      icon: Sparkles,
      title: 'Cook from My Fridge',
      desc: 'Our intelligent matching engine pairs recipes with what you have and calculates exact missing ingredients.',
      color: 'text-culinary-600 bg-culinary-50',
    },
    {
      icon: ShoppingBag,
      title: '1-Click Shopping List',
      desc: 'Automatically bridge recipe gaps with one click. Never create duplicate grocery entries.',
      color: 'text-amber-600 bg-amber-50',
    },
    {
      icon: ChefHat,
      title: 'Culinary Community',
      desc: 'Share signature dishes, explore global kitchen creations, and favorite community recipes.',
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200/60 bg-gradient-to-b from-white via-slate-50/50 to-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Left Content */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-6"
            >
              {/* Product Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-culinary-50 border border-culinary-200/80 shadow-soft text-culinary-800 text-xs font-semibold">
                <Compass className="w-4 h-4 text-culinary-600 animate-spin-slow" />
                <span>Smart Pantry & Recipe Discovery System</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy-950 tracking-tight leading-[1.15]">
                Cook smarter with what you <span className="text-culinary-600 underline decoration-culinary-200 decoration-wavy decoration-2">already have</span>.
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                Transform ingredients in your fridge into gourmet meals. Eliminate food waste, discover chef-crafted recipes, and generate smart grocery lists in seconds.
              </p>

              {/* Call-to-action buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to={isAuthenticated ? '/my-kitchen' : '/register'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft hover:shadow-soft-md transition active:scale-95"
                >
                  <Refrigerator className="w-4 h-4" />
                  <span>Start Your Kitchen</span>
                </Link>

                <Link
                  to="/explore"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-navy-900 border border-slate-200 font-bold text-sm shadow-soft transition"
                >
                  <Compass className="w-4 h-4 text-slate-500" />
                  <span>Explore Recipes</span>
                </Link>
              </div>

              {/* Social Proof metrics */}
              <div className="pt-6 flex items-center gap-8 border-t border-slate-200/80">
                <div>
                  <span className="text-xl font-extrabold text-navy-900 block">100%</span>
                  <span className="text-xs text-slate-500">MERN Native</span>
                </div>
                <div>
                  <span className="text-xl font-extrabold text-navy-900 block">0 min</span>
                  <span className="text-xs text-slate-500">Food Waste Mindset</span>
                </div>
                <div>
                  <span className="text-xl font-extrabold text-navy-900 block">Instant</span>
                  <span className="text-xs text-slate-500">Fridge Matching</span>
                </div>
              </div>
            </motion.div>

            {/* Hero Right Visual (Modern Organic Presentation Card) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-soft-lg border border-slate-200/80">
                {/* Visual Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    <span className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                      Fridge Match Engine
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-culinary-700 bg-culinary-50 px-2.5 py-0.5 rounded-full">
                    Active
                  </span>
                </div>

                {/* Simulated Pantry Item tags */}
                <div className="py-4 space-y-2">
                  <p className="text-xs font-medium text-slate-400">Detected in your Fridge:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Tomato', 'Onion', 'Egg', 'Cheddar Cheese', 'Olive Oil'].map((item) => (
                      <span
                        key={item}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-navy-900 border border-slate-200/60"
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Match Result Preview Card */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                      100% Match • Ready to cook!
                    </span>
                    <span className="text-xs text-slate-400">15 mins</span>
                  </div>
                  <h4 className="text-sm font-bold text-navy-900">
                    Classic Fluffy Spanish Omelette
                  </h4>
                  <p className="text-xs text-slate-500 leading-snug">
                    You have all 5 required ingredients ready in your digital pantry!
                  </p>
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">0 Missing Ingredients</span>
                    <span className="font-bold text-culinary-600">Start Cooking →</span>
                  </div>
                </div>

                {/* Second Teaser Card with missing item */}
                <div className="mt-3 bg-slate-50 rounded-2xl p-3 border border-slate-200/70 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-navy-900">Rustic Garlic Spaghetti</h5>
                    <p className="text-[11px] text-amber-700 font-medium">1 Missing: Parmesan Cheese</p>
                  </div>
                  <span className="text-[11px] font-bold text-culinary-700 bg-culinary-100/80 px-2 py-1 rounded-lg">
                    + Add to list
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Value Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Engineered for Modern Home Chefs
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Everything you need to orchestrate your kitchen, turn odds and ends into culinary masterpieces, and keep your groceries organized.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat, index) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft hover:shadow-soft-md transition flex flex-col justify-between"
              >
                <div>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${feat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900 mb-2">{feat.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{feat.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured Recipes Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-culinary-600 uppercase tracking-wider mb-1">
              <TrendingUp className="w-4 h-4" />
              <span>Trending Discoveries</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Featured Community Recipes
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-culinary-600 hover:text-culinary-700"
          >
            <span>View all recipes</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 bg-white rounded-2xl animate-pulse border border-slate-200"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredRecipes.map((recipe) => (
              <RecipeCard key={recipe._id} recipe={recipe} />
            ))}
          </div>
        )}
      </section>

      {/* Call to Action Box */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-navy-900 to-navy-950 rounded-3xl p-8 sm:p-12 text-white shadow-soft-lg flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl text-center md:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to transform your kitchen experience?
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Create your free digital pantry in 30 seconds, add your current fridge ingredients, and instantly see what delicious dishes you can make right now.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <Link
              to={isAuthenticated ? '/my-kitchen' : '/register'}
              className="px-6 py-3.5 rounded-2xl bg-culinary-500 hover:bg-culinary-600 text-white font-bold text-sm shadow-soft transition active:scale-95"
            >
              Get Started Free
            </Link>
            <Link
              to="/explore"
              className="px-6 py-3.5 rounded-2xl bg-navy-800 hover:bg-navy-700 text-white font-bold text-sm border border-navy-700 transition"
            >
              Browse Catalog
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
