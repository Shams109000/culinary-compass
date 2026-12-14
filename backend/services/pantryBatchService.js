const Pantry = require('../models/Pantry');
const { singularize } = require('./matchingService');
const {
  toLocalDateKey,
  parseLocalDateKeyToDate,
  diffDaysFromToday,
  inferCategoryForIngredient,
  getSuggestedExpiryDateKey,
} = require('../config/expiryConfig');

const UNIT_ALIAS_MAP = {
  piece: 'pieces',
  pieces: 'pieces',
  pc: 'pieces',
  pcs: 'pieces',
  gram: 'grams',
  grams: 'grams',
  g: 'grams',
  kilogram: 'kg',
  kilograms: 'kg',
  kg: 'kg',
  milliliter: 'ml',
  milliliters: 'ml',
  millilitre: 'ml',
  millilitres: 'ml',
  ml: 'ml',
  liter: 'liters',
  liters: 'liters',
  litre: 'liters',
  litres: 'liters',
  l: 'liters',
  slice: 'slices',
  slices: 'slices',
  clove: 'cloves',
  cloves: 'cloves',
  bulb: 'bulbs',
  bulbs: 'bulbs',
  bunch: 'bunch',
  bunches: 'bunch',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tbsp: 'tbsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  tsp: 'tsp',
  cups: 'cup',
  cup: 'cup',
  loaf: 'loaf',
  loaves: 'loaf',
};

const normalizePantryIngredientKey = (rawName = '') => {
  const cleaned = String(rawName)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .filter(Boolean)
    .map(singularize)
    .join(' ');
};

const normalizeUnitKey = (rawUnit = 'pieces') => {
  const cleaned = String(rawUnit || 'pieces')
    .toLowerCase()
    .trim();
  return UNIT_ALIAS_MAP[cleaned] || cleaned || 'pieces';
};

/**
 * Safely enriches legacy Pantry records in-place with batch metadata without
 * modifying quantities, expiry dates, or original createdAt timestamps.
 */
const ensureLegacyBatchesMigrated = async (userId) => {
  const legacyDocs = await Pantry.find({
    user: userId,
    $or: [
      { addedDate: { $exists: false } },
      { addedDate: null },
      { addedDate: '' },
      { normalizedIngredient: { $exists: false } },
      { normalizedIngredient: '' },
      { unitNormalized: { $exists: false } },
      { unitNormalized: null },
      { unitNormalized: '' },
      // Repair any docs that received a stale 'pieces' default while unit is non-pieces
      { unitNormalized: 'pieces', unit: { $nin: ['piece', 'pieces', 'pc', 'pcs', ''] } },
    ],
  });

  if (legacyDocs.length === 0) return;

  for (const doc of legacyDocs) {
    let changed = false;
    const expectedNormIng = normalizePantryIngredientKey(doc.ingredient);
    if (!doc.normalizedIngredient) {
      doc.normalizedIngredient = expectedNormIng;
      changed = true;
    }
    const expectedNormUnit = normalizeUnitKey(doc.unit);
    if (!doc.unitNormalized || doc.unitNormalized !== expectedNormUnit) {
      doc.unitNormalized = expectedNormUnit;
      changed = true;
    }
    if (!doc.addedDate) {
      doc.addedDate = toLocalDateKey(doc.createdAt || new Date());
      changed = true;
    }
    if (doc.expiryDate && !doc.expiryDateKey) {
      doc.expiryDateKey = toLocalDateKey(doc.expiryDate);
      changed = true;
    }
    if (doc.isDepleted === undefined) {
      doc.isDepleted = doc.quantity <= 0;
      changed = true;
    }
    if (changed) {
      try {
        await doc.save();
      } catch (err) {
        // If two legacy docs collapse onto the exact same batch key, keep existing record intact
        if (err.code !== 11000) {
          throw err;
        }
      }
    }
  }
};

const computeBatchStatus = (batchDoc, todayKey = toLocalDateKey(new Date())) => {
  const item = batchDoc.toObject ? batchDoc.toObject() : { ...batchDoc };
  const expKey = item.expiryDateKey || (item.expiryDate ? toLocalDateKey(item.expiryDate) : null);
  const addedKey = item.addedDate || toLocalDateKey(item.createdAt || new Date());

  let expiryStatus = 'fresh';
  let daysLeft = null;
  let expiryLabel = 'No expiry date';

  if (expKey) {
    daysLeft = diffDaysFromToday(expKey, todayKey);
    if (daysLeft < 0) {
      expiryStatus = 'expired';
      expiryLabel = 'Expired';
    } else if (daysLeft === 0) {
      expiryStatus = 'expiring-soon';
      expiryLabel = 'Expires today';
    } else if (daysLeft === 1) {
      expiryStatus = 'expiring-soon';
      expiryLabel = 'Expires tomorrow';
    } else if (daysLeft <= 3) {
      expiryStatus = 'expiring-soon';
      expiryLabel = `Expires in ${daysLeft} days`;
    } else {
      expiryStatus = 'fresh';
      expiryLabel = `Expires in ${daysLeft} days`;
    }
  }

  return {
    ...item,
    addedDate: addedKey,
    expiryDateKey: expKey,
    expiryStatus,
    daysLeft,
    expiryLabel,
  };
};

const sortBatchesFIFO = (batches) => {
  return [...batches].sort((a, b) => {
    const aExp = a.expiryDateKey || (a.expiryDate ? toLocalDateKey(a.expiryDate) : null);
    const bExp = b.expiryDateKey || (b.expiryDate ? toLocalDateKey(b.expiryDate) : null);

    if (aExp && !bExp) return -1;
    if (!aExp && bExp) return 1;
    if (aExp && bExp && aExp !== bExp) {
      return aExp.localeCompare(bExp);
    }
    return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
  });
};

const buildGroupedPantry = (formattedBatches) => {
  const groupsMap = new Map();

  for (const batch of formattedBatches) {
    const key = batch.normalizedIngredient || normalizePantryIngredientKey(batch.ingredient);
    if (!groupsMap.has(key)) {
      groupsMap.set(key, []);
    }
    groupsMap.get(key).push(batch);
  }

  const groupedIngredients = [];

  for (const [normalizedIngredient, rawGroup] of groupsMap.entries()) {
    const batches = sortBatchesFIFO(rawGroup);

    // Sum quantities per distinct unit without merging different units
    const unitTotalsMap = new Map();
    for (const b of batches) {
      const uKey = b.unitNormalized || normalizeUnitKey(b.unit);
      if (!unitTotalsMap.has(uKey)) {
        unitTotalsMap.set(uKey, {
          unit: b.unit || uKey,
          unitNormalized: uKey,
          totalQuantity: 0,
        });
      }
      const entry = unitTotalsMap.get(uKey);
      entry.totalQuantity = Math.round((entry.totalQuantity + (Number(b.quantity) || 0)) * 1000) / 1000;
    }

    let worstStatus = 'fresh';
    if (batches.some((b) => b.expiryStatus === 'expired')) {
      worstStatus = 'expired';
    } else if (batches.some((b) => b.expiryStatus === 'expiring-soon')) {
      worstStatus = 'expiring-soon';
    }

    const earliestWithExpiry = batches.find((b) => b.expiryDateKey);

    groupedIngredients.push({
      normalizedIngredient,
      ingredient: batches[0].ingredient,
      category: batches[0].category,
      totalsByUnit: Array.from(unitTotalsMap.values()),
      totalBatches: batches.length,
      worstStatus,
      earliestExpiry: earliestWithExpiry
        ? {
            expiryDateKey: earliestWithExpiry.expiryDateKey,
            expiryStatus: earliestWithExpiry.expiryStatus,
            daysLeft: earliestWithExpiry.daysLeft,
            expiryLabel: earliestWithExpiry.expiryLabel,
          }
        : null,
      batches,
    });
  }

  const summary = {
    totalBatches: formattedBatches.length,
    totalIngredients: groupedIngredients.length,
    freshBatches: formattedBatches.filter((b) => b.expiryStatus === 'fresh').length,
    expiringSoonBatches: formattedBatches.filter((b) => b.expiryStatus === 'expiring-soon').length,
    expiringTodayBatches: formattedBatches.filter((b) => b.daysLeft === 0).length,
    expiringTomorrowBatches: formattedBatches.filter((b) => b.daysLeft === 1).length,
    expiredBatches: formattedBatches.filter((b) => b.expiryStatus === 'expired').length,
  };

  return { groupedIngredients, summary };
};

/**
 * Intelligent Batch Add / Merge:
 * Same ingredient + same day + same expiry date + same unit => atomically increment quantity.
 * Any difference => create a new independent batch.
 */
const addOrMergeBatch = async (userId, payload) => {
  await ensureLegacyBatchesMigrated(userId);

  const {
    ingredient,
    quantity,
    unit = 'pieces',
    category,
    storageType = 'refrigerated',
    isOpened = false,
    addedDate,
    expiryDate,
  } = payload;

  const trimmedName = String(ingredient || '').trim();
  const numericQty = Number(quantity);
  const displayUnit = String(unit || 'pieces').trim() || 'pieces';
  const unitNormalized = normalizeUnitKey(displayUnit);
  const normalizedIngredient = normalizePantryIngredientKey(trimmedName);

  const resolvedCategory = category || inferCategoryForIngredient(trimmedName) || 'Other';
  const resolvedStorage = ['refrigerated', 'frozen', 'room_temp'].includes(storageType)
    ? storageType
    : 'refrigerated';

  const addedDateKey = toLocalDateKey(addedDate || new Date());

  let expiryDateKey = null;
  let expiryDateObj = null;

  if (expiryDate) {
    expiryDateKey = toLocalDateKey(expiryDate);
    expiryDateObj = parseLocalDateKeyToDate(expiryDateKey);
  } else {
    const suggested = getSuggestedExpiryDateKey({
      ingredient: trimmedName,
      category: resolvedCategory,
      storageType: resolvedStorage,
      isOpened: Boolean(isOpened),
      addedDate: addedDateKey,
    });
    expiryDateKey = suggested.expiryDateKey;
    expiryDateObj = parseLocalDateKeyToDate(expiryDateKey);
  }

  const filter = {
    user: userId,
    normalizedIngredient,
    addedDate: addedDateKey,
    expiryDateKey,
    unitNormalized,
    isDepleted: false,
  };

  const update = {
    $inc: { quantity: numericQty },
    $setOnInsert: {
      user: userId,
      ingredient: trimmedName,
      normalizedIngredient,
      unit: displayUnit,
      unitNormalized,
      category: resolvedCategory,
      storageType: resolvedStorage,
      isOpened: Boolean(isOpened),
      addedDate: addedDateKey,
      expiryDate: expiryDateObj,
      expiryDateKey,
      isDepleted: false,
    },
  };

  try {
    const result = await Pantry.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      includeResultMetadata: true,
    });

    return {
      batch: result.value,
      merged: Boolean(result.lastErrorObject?.updatedExisting),
    };
  } catch (err) {
    // Handle concurrent insert race condition safely by retrying atomic increment
    if (err.code === 11000) {
      const updated = await Pantry.findOneAndUpdate(
        filter,
        { $inc: { quantity: numericQty } },
        { new: true }
      );
      if (updated) {
        return { batch: updated, merged: true };
      }
    }
    throw err;
  }
};

/**
 * Consumes a specified quantity of an ingredient using FIFO:
 * 1. Earliest expiry date first
 * 2. Oldest createdAt as tie-breaker
 * 3. Never modifies unrelated batches or sets negative quantities
 */
const consumeIngredientFIFO = async (userId, { ingredient, quantity, unit }) => {
  await ensureLegacyBatchesMigrated(userId);

  const numericQty = Number(quantity);
  if (!Number.isFinite(numericQty) || numericQty <= 0) {
    const err = new Error('Consume quantity must be greater than 0');
    err.statusCode = 400;
    throw err;
  }

  const normalizedIngredient = normalizePantryIngredientKey(ingredient);
  if (!normalizedIngredient) {
    const err = new Error('Ingredient name is required');
    err.statusCode = 400;
    throw err;
  }

  const query = {
    user: userId,
    normalizedIngredient,
    isDepleted: { $ne: true },
    quantity: { $gt: 0 },
  };

  if (unit) {
    query.unitNormalized = normalizeUnitKey(unit);
  }

  const matchingBatches = await Pantry.find(query);
  if (matchingBatches.length === 0) {
    const err = new Error(`No active stock found for ${ingredient}`);
    err.statusCode = 404;
    throw err;
  }

  // Ensure we don't consume across incompatible units if unit wasn't specified
  const distinctUnits = Array.from(new Set(matchingBatches.map((b) => b.unitNormalized)));
  if (!unit && distinctUnits.length > 1) {
    const err = new Error(
      `Multiple units exist for ${ingredient} (${distinctUnits.join(', ')}). Please specify which unit to consume.`
    );
    err.statusCode = 400;
    throw err;
  }

  const fifoBatches = sortBatchesFIFO(matchingBatches);
  const totalAvailable = fifoBatches.reduce((sum, b) => sum + b.quantity, 0);

  if (totalAvailable + 1e-9 < numericQty) {
    const err = new Error(
      `Insufficient quantity for ${ingredient}. Available: ${Math.round(totalAvailable * 1000) / 1000} ${fifoBatches[0].unit}`
    );
    err.statusCode = 400;
    throw err;
  }

  let remainingToConsume = numericQty;
  const consumedBatches = [];
  const depletedBatches = [];

  for (const batch of fifoBatches) {
    if (remainingToConsume <= 1e-9) break;

    const take = Math.min(batch.quantity, remainingToConsume);
    const nextQty = Math.max(0, Math.round((batch.quantity - take) * 1000) / 1000);

    batch.quantity = nextQty;
    if (nextQty <= 0) {
      batch.isDepleted = true;
      depletedBatches.push({
        _id: batch._id,
        ingredient: batch.ingredient,
        unit: batch.unit,
        expiryDateKey: batch.expiryDateKey,
      });
    }

    await batch.save();

    consumedBatches.push({
      _id: batch._id,
      taken: Math.round(take * 1000) / 1000,
      remaining: nextQty,
      isDepleted: nextQty <= 0,
      expiryDateKey: batch.expiryDateKey,
    });

    remainingToConsume = Math.max(0, Math.round((remainingToConsume - take) * 1000) / 1000);
  }

  const remainingTotal = Math.max(0, Math.round((totalAvailable - numericQty) * 1000) / 1000);

  return {
    ingredient: fifoBatches[0].ingredient,
    unit: fifoBatches[0].unit,
    consumedQuantity: numericQty,
    consumedBatches,
    depletedBatches,
    remainingTotal,
  };
};

module.exports = {
  normalizePantryIngredientKey,
  normalizeUnitKey,
  ensureLegacyBatchesMigrated,
  computeBatchStatus,
  sortBatchesFIFO,
  buildGroupedPantry,
  addOrMergeBatch,
  consumeIngredientFIFO,
};
