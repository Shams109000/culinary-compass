/**
 * Culinary Compass - Cook from My Fridge Matching Engine
 * Performs controlled ingredient normalization and matching.
 */

// Common singularization replacements for culinary ingredients
const singularize = (word) => {
  if (!word || typeof word !== 'string') return '';
  let str = word.toLowerCase().trim();

  // Known irregular or culinary plurals
  const dictionary = {
    tomatoes: 'tomato',
    potatoes: 'potato',
    onions: 'onion',
    shallots: 'shallot',
    scallions: 'scallion',
    carrots: 'carrot',
    mushrooms: 'mushroom',
    eggs: 'egg',
    cloves: 'clove',
    chillies: 'chili',
    chilies: 'chili',
    berries: 'berry',
    strawberries: 'strawberry',
    blueberries: 'blueberry',
    lemons: 'lemon',
    limes: 'lime',
    apples: 'apple',
    bananas: 'banana',
    avocados: 'avocado',
    peaches: 'peach',
    peppers: 'pepper',
    capsicums: 'capsicum',
    zucchinis: 'zucchini',
    cucumbers: 'cucumber',
    sausages: 'sausage',
    tortillas: 'tortilla',
    noodles: 'noodle',
    beans: 'bean',
    lentils: 'lentil',
    peas: 'pea',
    leaves: 'leaf',
  };

  if (dictionary[str]) {
    return dictionary[str];
  }

  // Controlled suffix rules
  if (str.endsWith('ies') && str.length > 4) {
    return str.slice(0, -3) + 'y';
  }
  if (str.endsWith('es') && (str.endsWith('shes') || str.endsWith('ches') || str.endsWith('xes'))) {
    return str.slice(0, -2);
  }
  if (str.endsWith('s') && !str.endsWith('ss') && !str.endsWith('us') && !str.endsWith('is')) {
    return str.slice(0, -1);
  }

  return str;
};

/**
 * Normalizes an ingredient string by removing noise, prep words, and standardizing terms.
 */
const normalizeIngredient = (rawName) => {
  if (!rawName || typeof rawName !== 'string') return '';

  let name = rawName.toLowerCase();

  // Remove content inside parentheses e.g. "diced", "chopped"
  name = name.replace(/\([^)]*\)/g, ' ');

  // Remove common prep terms
  const noiseWords = [
    'fresh', 'organic', 'raw', 'chopped', 'diced', 'minced', 'sliced', 
    'grated', 'shredded', 'peeled', 'crushed', 'ground', 'boneless', 
    'skinless', 'extra virgin', 'pure', 'dry', 'dried', 'warm', 'cold'
  ];

  const words = name
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !noiseWords.includes(w))
    .map(singularize);

  return words.join(' ').trim();
};

/**
 * Checks if a single recipe ingredient matches any pantry item.
 */
const matchesIngredient = (recipeIngName, pantryList) => {
  const normRecipe = normalizeIngredient(recipeIngName);
  if (!normRecipe) return null;

  for (const pantryItem of pantryList) {
    const rawPantry = typeof pantryItem === 'string' ? pantryItem : pantryItem.ingredient;
    const normPantry = normalizeIngredient(rawPantry);

    if (!normPantry) continue;

    // 1. Exact match after normalization
    if (normRecipe === normPantry) {
      return pantryItem;
    }

    // 2. Word boundary containment
    // E.g., pantry: "cheddar cheese" matches recipe: "cheese"
    // or pantry: "bell pepper" matches recipe: "green bell pepper"
    const recipeWords = normRecipe.split(' ');
    const pantryWords = normPantry.split(' ');

    // Check if the base ingredient token matches
    const hasWordOverlap = recipeWords.some((rw) =>
      pantryWords.some((pw) => rw === pw && rw.length > 2)
    );

    // Prevent false positives: "butter" vs "peanut butter", "water" vs "watermelon"
    const isExcludedMismatch =
      (normRecipe.includes('peanut butter') && !normPantry.includes('peanut')) ||
      (normPantry.includes('peanut butter') && !normRecipe.includes('peanut')) ||
      (normRecipe === 'salt' && normPantry.includes('butter')) ||
      (normRecipe === 'water' && normPantry.includes('melon'));

    if (hasWordOverlap && !isExcludedMismatch) {
      return pantryItem;
    }
  }

  return null;
};

/**
 * Evaluates a recipe against a user's pantry.
 */
const evaluateRecipeAgainstPantry = (recipeDoc, pantryItems) => {
  const recipe = recipeDoc.toObject ? recipeDoc.toObject() : { ...recipeDoc };
  const ingredients = recipe.ingredients || [];

  const matchingIngredients = [];
  const missingIngredients = [];

  ingredients.forEach((ing) => {
    const matchedPantry = matchesIngredient(ing.name, pantryItems);
    if (matchedPantry) {
      // Sum total available quantity across matching active batches sharing the same unit
      let combinedQty = typeof matchedPantry === 'object' ? matchedPantry.quantity : null;
      if (typeof matchedPantry === 'object' && matchedPantry.normalizedIngredient) {
        const matchingBatches = pantryItems.filter(
          (p) =>
            p.normalizedIngredient === matchedPantry.normalizedIngredient &&
            (p.unitNormalized || p.unit) === (matchedPantry.unitNormalized || matchedPantry.unit)
        );
        if (matchingBatches.length > 0) {
          combinedQty =
            Math.round(
              matchingBatches.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0) * 1000
            ) / 1000;
        }
      }

      matchingIngredients.push({
        name: ing.name,
        requiredQuantity: ing.quantity,
        unit: ing.unit,
        inPantry: true,
        pantryQuantity: combinedQty,
        pantryUnit: typeof matchedPantry === 'object' ? matchedPantry.unit : null,
      });
    } else {
      missingIngredients.push({
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        inPantry: false,
      });
    }
  });

  const totalCount = ingredients.length;
  const matchingCount = matchingIngredients.length;
  const missingCount = missingIngredients.length;
  const matchPercentage = totalCount > 0 ? Math.round((matchingCount / totalCount) * 100) : 0;

  return {
    ...recipe,
    matchingCount,
    missingCount,
    totalCount,
    matchPercentage,
    matchingIngredients,
    missingIngredients,
    canCookNow: missingCount === 0 && totalCount > 0,
  };
};

module.exports = {
  normalizeIngredient,
  singularize,
  matchesIngredient,
  evaluateRecipeAgainstPantry,
};
