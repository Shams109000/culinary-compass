/**
 * Configurable Category & Ingredient Expiry Rules (Shelf Life in Days)
 * Adjust values here without modifying controllers or UI components.
 */

const PANTRY_CATEGORIES = [
  'Dairy Products',
  'Vegetables',
  'Fruits',
  'Eggs',
  'Meat',
  'Fish & Seafood',
  'Bakery Products',
  'Grains & Cereals',
  'Spices & Seasonings',
  'Canned & Packaged Food',
  'Frozen Food',
  'Beverages',
  'Other',
];

const LEGACY_CATEGORIES = [
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Pantry & Grains',
  'Bakery',
];

const CATEGORY_DEFAULT_DAYS = {
  'Dairy Products': 7,
  Vegetables: 7,
  Fruits: 7,
  Eggs: 21,
  Meat: 3,
  'Fish & Seafood': 2,
  'Bakery Products': 5,
  'Grains & Cereals': 180,
  'Spices & Seasonings': 180,
  'Canned & Packaged Food': 90,
  'Frozen Food': 90,
  Beverages: 30,
  Other: 7,
  // Legacy category fallbacks
  Produce: 7,
  'Dairy & Eggs': 7,
  'Meat & Seafood': 3,
  'Pantry & Grains': 180,
  Bakery: 5,
};

// Specific ingredient shelf-life overrides by storage type (days)
// Keys are matched case-insensitively as substrings/words.
const INGREDIENT_OVERRIDES = [
  {
    keywords: ['milk', 'buttermilk', 'cream'],
    category: 'Dairy Products',
    days: { refrigerated: 7, frozen: 60, room_temp: 1 },
    openedDays: { refrigerated: 5, frozen: 60, room_temp: 1 },
  },
  {
    keywords: ['yogurt', 'curd', 'dahi'],
    category: 'Dairy Products',
    days: { refrigerated: 10, frozen: 30, room_temp: 1 },
    openedDays: { refrigerated: 5, frozen: 30, room_temp: 1 },
  },
  {
    keywords: ['paneer', 'feta', 'mozzarella', 'ricotta', 'cottage cheese'],
    category: 'Dairy Products',
    days: { refrigerated: 7, frozen: 60, room_temp: 1 },
    openedDays: { refrigerated: 4, frozen: 60, room_temp: 1 },
  },
  {
    keywords: ['cheddar', 'parmesan', 'cheese'],
    category: 'Dairy Products',
    days: { refrigerated: 21, frozen: 90, room_temp: 2 },
    openedDays: { refrigerated: 14, frozen: 90, room_temp: 1 },
  },
  {
    keywords: ['butter', 'ghee'],
    category: 'Dairy Products',
    days: { refrigerated: 30, frozen: 180, room_temp: 7 },
    openedDays: { refrigerated: 21, frozen: 180, room_temp: 5 },
  },
  {
    keywords: ['egg'],
    category: 'Eggs',
    days: { refrigerated: 21, frozen: 90, room_temp: 7 },
  },
  {
    keywords: ['spinach', 'lettuce', 'kale', 'coriander', 'cilantro', 'parsley', 'mint', 'basil', 'greens'],
    category: 'Vegetables',
    days: { refrigerated: 5, frozen: 90, room_temp: 1 },
  },
  {
    keywords: ['mushroom'],
    category: 'Vegetables',
    days: { refrigerated: 5, frozen: 90, room_temp: 2 },
  },
  {
    keywords: ['potato', 'onion', 'garlic', 'shallot', 'ginger', 'sweet potato'],
    category: 'Vegetables',
    days: { refrigerated: 21, frozen: 180, room_temp: 21 },
  },
  {
    keywords: ['carrot', 'beet', 'cabbage', 'radish'],
    category: 'Vegetables',
    days: { refrigerated: 14, frozen: 180, room_temp: 5 },
  },
  {
    keywords: ['tomato', 'bell pepper', 'capsicum', 'cucumber', 'broccoli', 'cauliflower', 'zucchini'],
    category: 'Vegetables',
    days: { refrigerated: 7, frozen: 120, room_temp: 3 },
  },
  {
    keywords: ['berry', 'strawberry', 'blueberry', 'raspberry', 'blackberry'],
    category: 'Fruits',
    days: { refrigerated: 4, frozen: 180, room_temp: 1 },
  },
  {
    keywords: ['banana', 'avocado', 'mango', 'peach'],
    category: 'Fruits',
    days: { refrigerated: 7, frozen: 90, room_temp: 5 },
  },
  {
    keywords: ['apple', 'orange', 'lemon', 'lime', 'pear'],
    category: 'Fruits',
    days: { refrigerated: 21, frozen: 120, room_temp: 10 },
  },
  {
    keywords: ['mince', 'ground meat', 'ground beef', 'ground chicken'],
    category: 'Meat',
    days: { refrigerated: 2, frozen: 90, room_temp: 1 },
  },
  {
    keywords: ['chicken', 'beef', 'pork', 'lamb', 'mutton', 'turkey', 'meat', 'sausage', 'bacon'],
    category: 'Meat',
    days: { refrigerated: 3, frozen: 90, room_temp: 1 },
  },
  {
    keywords: ['fish', 'salmon', 'tuna', 'shrimp', 'prawn', 'crab', 'seafood', 'fillet'],
    category: 'Fish & Seafood',
    days: { refrigerated: 2, frozen: 90, room_temp: 1 },
  },
  {
    keywords: ['bread', 'bun', 'baguette', 'croissant', 'bagel', 'tortilla', 'pita', 'cake', 'muffin'],
    category: 'Bakery Products',
    days: { refrigerated: 7, frozen: 60, room_temp: 5 },
  },
  {
    keywords: ['rice', 'pasta', 'spaghetti', 'noodle', 'flour', 'oats', 'cereal', 'lentil', 'dal', 'quinoa', 'bean'],
    category: 'Grains & Cereals',
    days: { refrigerated: 180, frozen: 365, room_temp: 180 },
  },
  {
    keywords: ['salt', 'pepper', 'turmeric', 'cumin', 'chili', 'paprika', 'oregano', 'cinnamon', 'spice', 'masala'],
    category: 'Spices & Seasonings',
    days: { refrigerated: 180, frozen: 365, room_temp: 180 },
  },
  {
    keywords: ['olive oil', 'oil', 'vinegar', 'sauce', 'ketchup', 'canned', 'tin', 'pickle', 'jam'],
    category: 'Canned & Packaged Food',
    days: { refrigerated: 90, frozen: 180, room_temp: 90 },
    openedDays: { refrigerated: 30, frozen: 180, room_temp: 14 },
  },
  {
    keywords: ['juice', 'soda', 'coffee', 'tea', 'drink', 'water', 'beverage'],
    category: 'Beverages',
    days: { refrigerated: 30, frozen: 180, room_temp: 30 },
    openedDays: { refrigerated: 7, frozen: 90, room_temp: 2 },
  },
];

const toLocalDateKey = (input = new Date()) => {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalDateKeyToDate = (dateKey) => {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const match = dateKey.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    const parsed = new Date(dateKey);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const [, year, month, day] = match;
  // Store at 12:00:00 UTC so calendar day stays stable across timezones
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12, 0, 0));
};

const addDaysToDateKey = (baseDateKey, days) => {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

const diffDaysFromToday = (targetDateKey, todayKey = toLocalDateKey(new Date())) => {
  if (!targetDateKey) return null;
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const [ey, em, ed] = targetDateKey.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const expUtc = Date.UTC(ey, em - 1, ed);
  return Math.round((expUtc - todayUtc) / 86400000);
};

const findIngredientOverride = (ingredientName = '') => {
  const lower = String(ingredientName).toLowerCase().trim();
  if (!lower) return null;
  return (
    INGREDIENT_OVERRIDES.find((rule) =>
      rule.keywords.some((kw) => lower.includes(kw))
    ) || null
  );
};

const inferCategoryForIngredient = (ingredientName = '') => {
  const lower = String(ingredientName).toLowerCase().trim();
  if (!lower) return null;
  if (lower.includes('frozen')) return 'Frozen Food';
  const match = findIngredientOverride(lower);
  return match ? match.category : null;
};

const calculateSuggestedShelfLifeDays = ({
  ingredient = '',
  category = 'Other',
  storageType = 'refrigerated',
  isOpened = false,
}) => {
  const lower = String(ingredient).toLowerCase();
  const effectiveStorage = lower.includes('frozen') ? 'frozen' : storageType || 'refrigerated';
  const override = findIngredientOverride(lower);

  if (override) {
    const sourceMap = isOpened && override.openedDays ? override.openedDays : override.days;
    if (sourceMap && sourceMap[effectiveStorage] !== undefined) {
      return sourceMap[effectiveStorage];
    }
  }

  let baseDays = CATEGORY_DEFAULT_DAYS[category] ?? 7;

  if (effectiveStorage === 'frozen') {
    baseDays = Math.max(baseDays, 90);
  } else if (effectiveStorage === 'room_temp') {
    if (['Dairy Products', 'Dairy & Eggs', 'Meat', 'Meat & Seafood', 'Fish & Seafood'].includes(category)) {
      baseDays = 1;
    } else if (category === 'Eggs') {
      baseDays = 7;
    } else if (['Vegetables', 'Fruits', 'Produce'].includes(category)) {
      baseDays = Math.min(baseDays, 5);
    }
  }

  if (isOpened) {
    if (category === 'Canned & Packaged Food') {
      baseDays = effectiveStorage === 'refrigerated' ? 4 : 7;
    } else if (category === 'Beverages') {
      baseDays = effectiveStorage === 'refrigerated' ? 7 : 2;
    } else if (baseDays > 14 && !['Grains & Cereals', 'Spices & Seasonings', 'Pantry & Grains'].includes(category)) {
      baseDays = Math.max(3, Math.round(baseDays * 0.5));
    }
  }

  return Math.max(1, baseDays);
};

const getSuggestedExpiryDateKey = ({
  ingredient = '',
  category = 'Other',
  storageType = 'refrigerated',
  isOpened = false,
  addedDate,
}) => {
  const baseKey = toLocalDateKey(addedDate || new Date());
  const days = calculateSuggestedShelfLifeDays({ ingredient, category, storageType, isOpened });
  return {
    expiryDateKey: addDaysToDateKey(baseKey, days),
    shelfLifeDays: days,
    baseDateKey: baseKey,
  };
};

module.exports = {
  PANTRY_CATEGORIES,
  LEGACY_CATEGORIES,
  CATEGORY_DEFAULT_DAYS,
  INGREDIENT_OVERRIDES,
  toLocalDateKey,
  parseLocalDateKeyToDate,
  addDaysToDateKey,
  diffDaysFromToday,
  inferCategoryForIngredient,
  calculateSuggestedShelfLifeDays,
  getSuggestedExpiryDateKey,
};
