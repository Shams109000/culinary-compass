import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChefHat,
  Compass,
  Refrigerator,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Check,
  Plus,
  UserPlus,
} from 'lucide-react';
import api from '../services/api';
import RecipeCard from '../components/recipe/RecipeCard';
import { useAuth } from '../context/AuthContext';

/* ---------- Static data (module scope: created once, not on every render) ---------- */

const FEATURES = [
  {
    icon: Refrigerator,
    title: 'Digital fridge inventory',
    desc: 'Track what you have and when it expires, so nothing gets forgotten at the back.',
    color: 'text-sky-600 bg-sky-50',
  },
  {
    icon: Sparkles,
    title: 'Cook from my fridge',
    desc: 'See recipes ranked by how many ingredients you already own, with the missing ones listed.',
    color: 'text-culinary-600 bg-culinary-50',
  },
  {
    icon: ShoppingBag,
    title: 'One-click shopping list',
    desc: 'Add only the missing ingredients to your list. Duplicates are skipped automatically.',
    color: 'text-amber-600 bg-amber-50',
  },
  {
    icon: ChefHat,
    title: 'Community recipes',
    desc: 'Share your own dishes, browse what others cook, and save your favourites.',
    color: 'text-purple-600 bg-purple-50',
  },
];

/* ---------- Config: adjust these to match your backend ---------- */

// GET with ?ingredients=tomato,onion&limit=12. Returns { recipes: [...] }
// containing public recipes that use ANY of those ingredients; ranking is done here.
const SEARCH_ENDPOINT = '/recipes';
// POST body sent as { items: [{ name, quantity, unit }, ...] } (signed-in users only)
const SHOPPING_ENDPOINT = '/shopping-list/batch';
const recipePath = (id) => `/recipe/${id}`;

// Only used if the featured recipes can't supply ingredient chips.
const STARTER_CHIPS = ['tomato', 'onion', 'egg', 'cheddar', 'garlic', 'spaghetti', 'parmesan', 'olive oil'];

/* ---------- Helpers ---------- */

const ingredientName = (i) =>
  (typeof i === 'string' ? i : i?.name || i?.ingredient?.name || '').trim();
const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const recipeTitle = (r) => r.title || r.name || 'Untitled recipe';
const recipeTime = (r) => {
  const t = r.totalTime ?? r.cookTime ?? r.cookingTime;
  if (!t) return null;
  return typeof t === 'number' ? `${t} min` : String(t);
};

const hasIngredient = (have, need) =>
  [...have].some((h) => need === h || need.includes(h) || h.includes(need));

/** Score recipes against the selected ingredients: fewest missing first, top 3 only. */
const rankMatches = (recipes, have) =>
  recipes
    .map((r) => ({
      id: r._id,
      name: recipeTitle(r),
      time: recipeTime(r),
      needs: [
        ...new Set((r.ingredients || []).map(ingredientName).filter(Boolean).map((n) => n.toLowerCase())),
      ],
    }))
    .filter((r) => r.id && r.needs.length > 0)
    .map((r) => {
      const missing = r.needs.filter((n) => !hasIngredient(have, n));
      return { ...r, missing, got: r.needs.length - missing.length };
    })
    .filter((r) => r.got > 0)
    .sort((x, y) => x.missing.length - y.missing.length || y.got - x.got)
    .slice(0, 3);

/* ---------- Small presentational pieces ---------- */

const RecipeSkeleton = () => (
  <div
    className="h-80 bg-white rounded-2xl animate-pulse border border-slate-200"
    aria-hidden="true"
  />
);

// Two lines: a strong first line, then a lighter second line (weight + tone, not just colour).
const HEADLINE_LINES = [
  { text: 'Cook smarter', className: 'text-navy-950 font-extrabold' },
{ text: 'with what you already have.', className: 'text-culinary-600 font-semibold' },
];

const FLOATERS = [
  { emoji: '🍅', pos: 'top-[10%] left-[3%]', size: 'text-4xl', delay: 0 },
  { emoji: '🧅', pos: 'top-[62%] left-[6%]', size: 'text-3xl', delay: 1.2 },
  { emoji: '🥚', pos: 'top-[8%] left-[44%]', size: 'text-3xl', delay: 2.1 },
  { emoji: '🧀', pos: 'top-[78%] left-[48%]', size: 'text-4xl', delay: 0.6 },
  { emoji: '🧄', pos: 'top-[16%] right-[4%]', size: 'text-3xl', delay: 1.8 },
  { emoji: '🌿', pos: 'top-[70%] right-[5%]', size: 'text-4xl', delay: 2.7 },
];

// A mask fades each blob's edge once, so nothing needs a live blur filter (which is what made
// the old version stutter). Only `transform` is animated, which the GPU handles smoothly.
const BLOB_MASK = 'radial-gradient(closest-side, #000 30%, transparent 100%)';
const blobStyle = { willChange: 'transform', WebkitMaskImage: BLOB_MASK, maskImage: BLOB_MASK };

/** Soft drifting colour glows plus ingredients that bob gently behind the hero. */
const HeroBackdrop = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    <motion.div
      className="absolute -top-28 -left-28 w-[26rem] h-[26rem] bg-culinary-200 opacity-60"
      style={blobStyle}
      animate={{ x: [0, 40, 0], y: [0, 24, 0] }}
      transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.div
      className="absolute -bottom-36 right-0 w-[30rem] h-[30rem] bg-amber-100 opacity-80"
      style={blobStyle}
      animate={{ x: [0, -36, 0], y: [0, -20, 0] }}
      transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
    />
    {FLOATERS.map(({ emoji, pos, size, delay }) => (
      <motion.span
        key={emoji}
        className={`absolute ${pos} ${size} opacity-25 select-none hidden sm:block`}
        style={{ willChange: 'transform' }}
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 7 + delay, repeat: Infinity, ease: 'easeInOut', delay }}
      >
        {emoji}
      </motion.span>
    ))}
  </div>
);

/** Headline whose words rise into place one after another, once, on load. */
const AnimatedHeadline = ({ reduce }) => {
  let n = 0; // running word index so the stagger continues across both lines
  return (
    <h1
      aria-label={HEADLINE_LINES.map((l) => l.text).join(' ')}
      className="text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.12]"
    >
      {HEADLINE_LINES.map(({ text, className }) => (
        <span key={text} className={`block ${className}`}>
          {reduce
            ? text
            : text.split(' ').map((word, i, words) => {
                const idx = n++;
                return (
                  <React.Fragment key={i}>
                    <motion.span
                      aria-hidden="true"
                      className="inline-block"
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.9, delay: 0.2 + idx * 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {word}
                    </motion.span>
                    {/* A real space between words, so spacing, wrapping and copy/paste all work */}
                    {i < words.length - 1 && ' '}
                  </React.Fragment>
                );
              })}
        </span>
      ))}
    </h1>
  );
};

const DemoCard = ({ children }) => (
  <div className="mx-auto max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-soft-lg border border-slate-200/80">
    {children}
  </div>
);

const MatchBar = ({ pct }) => (
  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden" aria-hidden="true">
    <div
      className={`h-full rounded-full transition-all duration-300 ${pct === 100 ? 'bg-emerald-500' : 'bg-culinary-500'}`}
      style={{ width: `${pct}%` }}
    />
  </div>
);

const rowClass = (ready) =>
  `rounded-2xl p-3.5 border transition-colors ${
    ready ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200/70'
  }`;

const primaryBtn =
  'inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-culinary-600 hover:bg-culinary-700 text-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2';
const ghostBtn =
  'inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 text-navy-900 hover:border-slate-300 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2';

/** Tap ingredients -> search the database -> show up to 3 real recipes that link to their pages. */
const RecipeFinder = ({ featured, ready, isAuthenticated, firstName }) => {
  const chips = useMemo(() => {
    const freq = new Map();
    featured.forEach((r) =>
      new Set((r.ingredients || []).map(ingredientName).filter(Boolean).map((n) => n.toLowerCase())).forEach((n) =>
        freq.set(n, (freq.get(n) || 0) + 1)
      )
    );
    const top = [...freq.entries()].sort((x, y) => y[1] - x[1]).map(([n]) => n).slice(0, 12);
    return top.length >= 4 ? top : STARTER_CHIPS;
  }, [featured]);

  const [have, setHave] = useState(() => new Set());
  const [result, setResult] = useState({ status: 'idle', items: [] });
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [added, setAdded] = useState({}); // recipe id -> 'adding' | 'added' | 'error'
  const seeded = useRef(false);

  // Start with a few ingredients selected, once, so the card shows results straight away.
  useEffect(() => {
    if (ready && !seeded.current) {
      seeded.current = true;
      setHave(new Set(chips.slice(0, 3)));
    }
  }, [ready, chips]);

  const toggle = useCallback((item) => {
    setHave((prev) => {
      const next = new Set(prev);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  }, []);

  // Debounced database search whenever the selection changes.
  const haveKey = [...have].sort().join(',');
  useEffect(() => {
    if (have.size === 0) {
      setResult({ status: 'idle', items: [] });
      return undefined;
    }
    const controller = new AbortController();
    setResult((r) => ({ ...r, status: 'loading' }));

    const timer = setTimeout(() => {
      api
        .get(SEARCH_ENDPOINT, {
          params: { ingredients: [...have].join(','), limit: 12 },
          signal: controller.signal,
        })
        .then((res) => {
          const items = rankMatches(res.data.recipes || [], have);
          setResult({ status: 'ready', items });
        })
        .catch((err) => {
          if (controller.signal.aborted || err?.code === 'ERR_CANCELED') return;
          // Do not fall back to previously loaded recipes when search fails
          setResult({ status: 'error', items: [] });
        });
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // `haveKey` is the stable identity of the selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [haveKey, searchAttempt]);

  const addMissing = async (m) => {
    setAdded((a) => ({ ...a, [m.id]: 'adding' }));
    try {
      await api.post(SHOPPING_ENDPOINT, {
        items: m.missing.map((name) => ({ name, quantity: 1, unit: 'pieces' })),
      });
      setAdded((a) => ({ ...a, [m.id]: 'added' }));
    } catch {
      setAdded((a) => ({ ...a, [m.id]: 'error' }));
    }
  };

  // Keep their picks so the register page can pre-fill the fridge after sign-up.
  const rememberPantry = () => {
    try {
      sessionStorage.setItem('pendingPantry', JSON.stringify([...have]));
    } catch {
      /* storage unavailable: carry on without it */
    }
  };

  const { status, items } = result;

  return (
    <DemoCard>
      <p className="text-sm font-semibold text-navy-900">
        {firstName ? `Hi ${firstName}, tap what's in your fridge` : "Tap what's in your fridge"}
      </p>

      <div className="flex flex-wrap gap-2 py-4" role="group" aria-label="Fridge ingredients">
        {chips.map((item) => {
          const on = have.has(item);
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              aria-pressed={on}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2 ${
                on
                  ? 'bg-culinary-600 border-culinary-600 text-white'
                  : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {titleCase(item)}
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        {status === 'idle' && (
          <p className="rounded-2xl border border-slate-200/70 bg-slate-50 p-4 text-center text-sm text-slate-500">
            Tap an ingredient to see recipes you can make.
          </p>
        )}

        {status === 'loading' && items.length === 0 && (
          <div className="space-y-2" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[76px] rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        )}

        {status === 'ready' && items.length === 0 && (
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50 p-5 text-center space-y-3">
            <p className="text-sm text-slate-600">No recipes use these yet. Try adding more ingredients.</p>
            <Link to="/explore" className={ghostBtn}>
              Browse all recipes
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-center space-y-3">
            <p className="text-sm text-rose-700 font-medium">
              We couldn&apos;t search recipes right now. Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => setSearchAttempt((n) => n + 1)}
              className={ghostBtn}
            >
              Retry search
            </button>
          </div>
        )}

        {items.length > 0 && (
          <ul className={`space-y-2 transition-opacity ${status === 'loading' ? 'opacity-60' : ''}`}>
            {items.map((r) => {
              const ready = r.missing.length === 0;
              const st = added[r.id];
              return (
                <motion.li
                  key={r.id}
                  layout="position"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className={`${rowClass(ready)} space-y-2`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <Link
                        to={recipePath(r.id)}
                        className="text-sm font-bold text-navy-900 hover:text-culinary-700 truncate block"
                      >
                        {r.name}
                      </Link>
                      <p className={`text-xs mt-0.5 break-words ${ready ? 'text-emerald-700 font-medium' : 'text-amber-700'}`}>
                        {ready ? 'You have everything' : `Missing: ${r.missing.map(titleCase).join(', ')}`}
                      </p>
                    </div>

                    {ready ? (
                      <Link to={recipePath(r.id)} className={`${primaryBtn} shrink-0 self-start sm:self-auto whitespace-nowrap`}>
                        Cook this
                      </Link>
                    ) : isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => addMissing(r)}
                        disabled={st === 'adding' || st === 'added'}
                        className={`${ghostBtn} shrink-0 self-start sm:self-auto whitespace-nowrap disabled:opacity-70`}
                      >
                        {st === 'added' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" /> Added
                          </>
                        ) : st === 'adding' ? (
                          'Adding…'
                        ) : st === 'error' ? (
                          'Retry'
                        ) : (
                          <>
                            <Plus className="w-3 h-3" aria-hidden="true" /> Add {r.missing.length} to list
                          </>
                        )}
                      </button>
                    ) : (
                      <Link
                        to="/register"
                        state={{ pendingList: r.missing }}
                        onClick={rememberPantry}
                        title="Create a free account to save your shopping list"
                        className={`${ghostBtn} shrink-0 self-start sm:self-auto whitespace-nowrap`}
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                        Add to list
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <MatchBar pct={Math.round((r.got / r.needs.length) * 100)} />
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {r.got} of {r.needs.length}
                      {r.time ? ` · ${r.time}` : ''}
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>

      {isAuthenticated ? (
        <Link
          to="/my-kitchen"
          className="mt-4 flex items-center justify-center gap-1.5 text-sm font-semibold text-culinary-600 hover:text-culinary-700"
        >
          Manage my fridge
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      ) : (
        have.size > 0 && (
          <Link
            to="/register"
            state={{ pendingPantry: [...have] }}
            onClick={rememberPantry}
            className="mt-4 flex items-center justify-center gap-2 w-full px-4 py-3 rounded-2xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Save these {have.size} ingredients to my kitchen
          </Link>
        )
      )}
    </DemoCard>
  );
};

/* ---------- Page ---------- */

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();
  const firstName = user?.name?.split(' ')[0];
  const reduceMotion = useReducedMotion();
  const [featuredRecipes, setFeaturedRecipes] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    api
      .get('/recipes?limit=12&sort=popular', { signal: controller.signal })
      .then((res) => {
        setFeaturedRecipes(res.data.recipes || []);
        setStatus('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.code === 'ERR_CANCELED') return;
        console.error('Failed to load featured recipes:', err);
        setStatus('error');
      });

    return () => controller.abort();
  }, [attempt]);

  const startPath = isAuthenticated ? '/my-kitchen' : '/register';

  // One page-load entrance for the hero only; skipped if the user prefers reduced motion.
  const heroMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45 },
      };

  return (
    <div className="space-y-20 pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24 border-b border-slate-200/60 bg-gradient-to-b from-white to-[#F8FAFC]">
        {!reduceMotion && <HeroBackdrop />}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <AnimatedHeadline reduce={reduceMotion} />

            <motion.p
              {...heroMotion}
              transition={{ duration: 0.8, delay: 2.0, ease: 'easeOut' }}
              className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed"
            >
              Add your fridge ingredients and see which recipes you can make right now, what's
              missing, and a shopping list for the gaps.
            </motion.p>

            <motion.div
              {...heroMotion}
              transition={{ duration: 0.8, delay: 2.3, ease: 'easeOut' }}
              className="flex flex-col sm:flex-row gap-3 pt-2"
            >
              <Link
                to={startPath}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2"
              >
                <Refrigerator className="w-4 h-4" aria-hidden="true" />
                {isAuthenticated ? 'Open my kitchen' : 'Start your kitchen'}
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-navy-900 border border-slate-200 font-bold text-sm shadow-soft transition focus:outline-none focus-visible:ring-2 focus-visible:ring-culinary-500 focus-visible:ring-offset-2"
              >
                <Compass className="w-4 h-4 text-slate-500" aria-hidden="true" />
                Explore recipes
              </Link>
            </motion.div>
          </div>

          <motion.div
            className="lg:col-span-5"
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.2, ease: 'easeOut' }}
          >
            <RecipeFinder
              featured={featuredRecipes}
              ready={status !== 'loading'}
              isAuthenticated={isAuthenticated}
              firstName={firstName}
            />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            Everything your kitchen needs in one place
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Plan meals around what you own, waste less, and shop only for what's missing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc, color }) => (
            <div
              key={title}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${color}`}>
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-navy-900 mb-1.5">{title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured recipes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-culinary-600 mb-1">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              Popular right now
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Featured community recipes
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-culinary-600 hover:text-culinary-700"
          >
            View all recipes
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {status === 'loading' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <RecipeSkeleton key={i} />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">We couldn't load recipes. Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="px-5 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-sm font-bold transition"
            >
              Retry
            </button>
          </div>
        )}

        {status === 'ready' &&
          (featuredRecipes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredRecipes.slice(0, 6).map((recipe) => (
                <RecipeCard key={recipe._id} recipe={recipe} />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">No recipes yet. Be the first to share one.</p>
              <Link
                to={isAuthenticated ? '/recipes/new' : '/register'}
                className="inline-block px-5 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-sm font-bold transition"
              >
                {isAuthenticated ? 'Add a recipe' : 'Create an account'}
              </Link>
            </div>
          ))}
      </section>

      {/* Closing call to action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-navy-900 rounded-3xl p-8 sm:p-12 text-white shadow-soft-lg flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl text-center md:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              See what you can cook tonight
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Create a free account, add your ingredients, and get matching recipes straight away.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            <Link
              to={startPath}
              className="px-6 py-3.5 rounded-2xl bg-culinary-500 hover:bg-culinary-600 text-white font-bold text-sm shadow-soft transition active:scale-95 text-center"
            >
              Get started free
            </Link>
            <Link
              to="/explore"
              className="px-6 py-3.5 rounded-2xl bg-navy-800 hover:bg-navy-700 text-white font-bold text-sm border border-navy-700 transition text-center"
            >
              Browse recipes
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
