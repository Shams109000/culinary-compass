const Pantry = require('../models/Pantry');
const {
  PANTRY_CATEGORIES,
  CATEGORY_DEFAULT_DAYS,
  toLocalDateKey,
  parseLocalDateKeyToDate,
  addDaysToDateKey,
  getSuggestedExpiryDateKey,
} = require('../config/expiryConfig');
const {
  normalizePantryIngredientKey,
  normalizeUnitKey,
  ensureLegacyBatchesMigrated,
  computeBatchStatus,
  sortBatchesFIFO,
  buildGroupedPantry,
  addOrMergeBatch,
  consumeIngredientFIFO,
} = require('../services/pantryBatchService');
const { matchesIngredient } = require('../services/matchingService');
const { MAX_SEARCH_LENGTH, buildSafeRegexQuery } = require('../utils/regexHelpers');

// Map legacy categories to new categories for seamless filtering
const CATEGORY_FILTER_ALIASES = {
  Vegetables: ['Vegetables', 'Produce'],
  Fruits: ['Fruits', 'Produce'],
  'Dairy Products': ['Dairy Products', 'Dairy & Eggs'],
  Eggs: ['Eggs', 'Dairy & Eggs'],
  Meat: ['Meat', 'Meat & Seafood'],
  'Fish & Seafood': ['Fish & Seafood', 'Meat & Seafood'],
  'Grains & Cereals': ['Grains & Cereals', 'Pantry & Grains'],
  'Bakery Products': ['Bakery Products', 'Bakery'],
};

// @desc    Get active pantry batches, grouped ingredients, and expiry summary
// @route   GET /api/pantry
// @access  Private
const getPantryItems = async (req, res, next) => {
  try {
    await ensureLegacyBatchesMigrated(req.user._id);

    const { search, category, sort, includeDepleted } = req.query;
    const query = { user: req.user._id };

    if (includeDepleted !== 'true') {
      query.isDepleted = { $ne: true };
      query.quantity = { $gt: 0 };
    }

    if (category && category !== 'All') {
      const aliases = CATEGORY_FILTER_ALIASES[category];
      query.category = aliases ? { $in: aliases } : category;
    }

    if (search && search.trim()) {
      if (search.trim().length > MAX_SEARCH_LENGTH) {
        return res.status(400).json({
          success: false,
          message: `Search query must be ${MAX_SEARCH_LENGTH} characters or less`,
        });
      }
      const safeRegex = buildSafeRegexQuery(search);
      if (safeRegex) {
        query.ingredient = safeRegex;
      }
    }

    let rawBatches = await Pantry.find(query);
    const todayKey = toLocalDateKey(new Date());

    let formattedBatches = rawBatches.map((doc) => computeBatchStatus(doc, todayKey));

    if (sort === 'name') {
      formattedBatches.sort((a, b) => a.ingredient.localeCompare(b.ingredient));
    } else if (sort === 'quantity') {
      formattedBatches.sort((a, b) => b.quantity - a.quantity);
    } else if (sort === 'newest') {
      formattedBatches.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      // Default FIFO order: earliest expiry first, then oldest createdAt
      formattedBatches = sortBatchesFIFO(formattedBatches);
    }

    const { groupedIngredients, summary } = buildGroupedPantry(formattedBatches);

    res.status(200).json({
      success: true,
      count: formattedBatches.length,
      items: formattedBatches, // preserved for backwards compatibility
      batches: formattedBatches,
      groupedIngredients,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a pantry batch (merges only if same ingredient + day + expiryDate + unit)
// @route   POST /api/pantry
// @access  Private
const addPantryItem = async (req, res, next) => {
  try {
    const { ingredient, quantity, expiryDate, addedDate } = req.body;

    if (!ingredient || !String(ingredient).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ingredient name is required',
      });
    }

    const numericQty = Number(quantity);
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a positive number',
      });
    }

    if (expiryDate && !parseLocalDateKeyToDate(expiryDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid expiry date provided',
      });
    }

    if (addedDate && !parseLocalDateKeyToDate(addedDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid addition date provided',
      });
    }

    const { batch, merged } = await addOrMergeBatch(req.user._id, req.body);
    const formatted = computeBatchStatus(batch);

    if (merged) {
      return res.status(200).json({
        success: true,
        merged: true,
        message: `Updated existing batch quantity for ${formatted.ingredient} (${formatted.quantity} ${formatted.unit}).`,
        item: formatted,
      });
    }

    return res.status(201).json({
      success: true,
      merged: false,
      message: 'Ingredient batch added to your pantry successfully!',
      item: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a single pantry batch independently
// @route   PUT /api/pantry/:id
// @access  Private
const updatePantryItem = async (req, res, next) => {
  try {
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry batch not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this batch' });
    }

    const { ingredient, quantity, unit, category, expiryDate, storageType, isOpened } = req.body;

    if (ingredient !== undefined) {
      const trimmedName = String(ingredient).trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          message: 'Ingredient name is required',
        });
      }
      item.ingredient = trimmedName;
      item.normalizedIngredient = normalizePantryIngredientKey(trimmedName);
    }

    if (quantity !== undefined) {
      const numericQty = Number(quantity);
      if (!Number.isFinite(numericQty) || numericQty < 0) {
        return res.status(400).json({
          success: false,
          message: 'Quantity cannot be negative',
        });
      }
      item.quantity = numericQty;
      item.isDepleted = numericQty <= 0;
    }

    if (unit !== undefined) {
      const trimmedUnit = String(unit).trim() || 'pieces';
      item.unit = trimmedUnit;
      item.unitNormalized = normalizeUnitKey(trimmedUnit);
    }

    if (category !== undefined) item.category = category;
    if (storageType !== undefined) item.storageType = storageType;
    if (isOpened !== undefined) item.isOpened = Boolean(isOpened);

    if (expiryDate !== undefined) {
      if (!expiryDate) {
        item.expiryDate = null;
        item.expiryDateKey = null;
      } else {
        const parsed = parseLocalDateKeyToDate(expiryDate);
        if (!parsed) {
          return res.status(400).json({
            success: false,
            message: 'Invalid expiry date provided',
          });
        }
        item.expiryDateKey = toLocalDateKey(expiryDate);
        item.expiryDate = parsed;
      }
    }

    if (!item.addedDate) {
      item.addedDate = toLocalDateKey(item.createdAt || new Date());
    }

    const updated = await item.save();
    const formatted = computeBatchStatus(updated);

    res.status(200).json({
      success: true,
      message: 'Batch updated successfully!',
      item: formatted,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Another matching batch with the same date, expiry, and unit already exists.',
      });
    }
    next(error);
  }
};

// @desc    Adjust batch quantity (+1 or -1)
// @route   PATCH /api/pantry/:id/adjust
// @access  Private
const adjustPantryQuantity = async (req, res, next) => {
  try {
    const { delta } = req.body;
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry batch not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const newQty = Math.round((item.quantity + (Number(delta) || 0)) * 1000) / 1000;

    if (newQty <= 0) {
      item.quantity = 0;
      item.isDepleted = true;
      await item.save();
      return res.status(200).json({
        success: true,
        message: `Batch depleted: all ${item.ingredient} in this batch has been consumed.`,
        deleted: true,
        depleted: true,
        itemId: req.params.id,
      });
    }

    item.quantity = newQty;
    item.isDepleted = false;
    const updated = await item.save();

    res.status(200).json({
      success: true,
      message: 'Batch quantity updated successfully!',
      item: computeBatchStatus(updated),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a single pantry batch
// @route   DELETE /api/pantry/:id
// @access  Private
const deletePantryItem = async (req, res, next) => {
  try {
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry batch not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Batch removed from your pantry.',
      itemId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove all pantry ingredients and batches for current user
// @route   DELETE /api/pantry
// @access  Private
const clearAllPantryItems = async (req, res, next) => {
  try {
    const result = await Pantry.deleteMany({ user: req.user._id });

    res.status(200).json({
      success: true,
      deletedCount: result.deletedCount || 0,
      message: 'All pantry ingredients have been removed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Consume ingredient quantity (earliest expiry first)
// @route   POST /api/pantry/consume
// @access  Private
const consumePantryIngredient = async (req, res, next) => {
  try {
    const result = await consumeIngredientFIFO(req.user._id, req.body);

    const hasDepleted = result.depletedBatches.length > 0;
    const message = hasDepleted
      ? `Consumed ${result.consumedQuantity} ${result.unit} of ${result.ingredient}. ${result.depletedBatches.length} batch depleted.`
      : `Consumed ${result.consumedQuantity} ${result.unit} of ${result.ingredient}.`;

    res.status(200).json({
      success: true,
      message,
      ...result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Consume matching recipe ingredients from pantry via FIFO
// @route   POST /api/pantry/consume-recipe
// @access  Private
const consumeRecipeIngredients = async (req, res, next) => {
  try {
    const { ingredients } = req.body;
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Recipe ingredients list is required',
      });
    }

    await ensureLegacyBatchesMigrated(req.user._id);

    const activeBatches = await Pantry.find({
      user: req.user._id,
      isDepleted: { $ne: true },
      quantity: { $gt: 0 },
    });

    const consumed = [];
    const depletedBatches = [];
    const skipped = [];

    for (const ing of ingredients) {
      const matched = matchesIngredient(ing.name, activeBatches);
      if (!matched) {
        skipped.push({ name: ing.name, reason: 'Not in pantry' });
        continue;
      }

      const recipeUnitKey = normalizeUnitKey(ing.unit || 'pieces');
      const matchedUnitKey = normalizeUnitKey(matched.unit || 'pieces');

      if (recipeUnitKey !== matchedUnitKey) {
        skipped.push({
          name: ing.name,
          reason: `Unit mismatch (recipe: ${ing.unit}, pantry: ${matched.unit})`,
        });
        continue;
      }

      const matchingSameUnit = activeBatches.filter(
        (b) =>
          b.normalizedIngredient === matched.normalizedIngredient &&
          b.unitNormalized === matchedUnitKey
      );
      const totalAvail = matchingSameUnit.reduce((s, b) => s + b.quantity, 0);
      const consumeQty = Math.min(totalAvail, Number(ing.quantity) || 1);

      if (consumeQty <= 0) {
        skipped.push({ name: ing.name, reason: 'No stock remaining' });
        continue;
      }

      const resFifo = await consumeIngredientFIFO(req.user._id, {
        ingredient: matched.ingredient,
        quantity: consumeQty,
        unit: matched.unit,
      });

      consumed.push({
        ingredient: resFifo.ingredient,
        quantity: resFifo.consumedQuantity,
        unit: resFifo.unit,
      });
      depletedBatches.push(...resFifo.depletedBatches);
    }

    res.status(200).json({
      success: true,
      message:
        consumed.length > 0
          ? `Updated pantry for ${consumed.length} ingredient${consumed.length > 1 ? 's' : ''}.`
          : 'No matching-unit pantry ingredients could be deducted automatically.',
      consumed,
      depletedBatches,
      skipped,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get expiring soon & expired active batches (within 3 days)
// @route   GET /api/pantry/expiring
// @access  Private
const getExpiringItems = async (req, res, next) => {
  try {
    await ensureLegacyBatchesMigrated(req.user._id);

    const todayKey = toLocalDateKey(new Date());
    const threeDaysKey = addDaysToDateKey(todayKey, 3);

    const activeBatches = await Pantry.find({
      user: req.user._id,
      isDepleted: { $ne: true },
      quantity: { $gt: 0 },
      expiryDateKey: { $ne: null, $lte: threeDaysKey },
    });

    const formatted = sortBatchesFIFO(
      activeBatches.map((doc) => computeBatchStatus(doc, todayKey))
    );

    res.status(200).json({
      success: true,
      count: formatted.length,
      items: formatted,
      batches: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Return expiry configuration & compute expiry preview
// @route   GET /api/pantry/expiry-config
// @access  Private
const getExpiryConfig = async (req, res) => {
  const { ingredient, category, storageType, isOpened, addedDate } = req.query;
  const suggestion = ingredient || category
    ? getSuggestedExpiryDateKey({
        ingredient,
        category,
        storageType,
        isOpened: isOpened === 'true',
        addedDate,
      })
    : null;

  res.status(200).json({
    success: true,
    categories: PANTRY_CATEGORIES,
    categoryDefaults: CATEGORY_DEFAULT_DAYS,
    suggestion,
  });
};

module.exports = {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  adjustPantryQuantity,
  deletePantryItem,
  clearAllPantryItems,
  consumePantryIngredient,
  consumeRecipeIngredients,
  getExpiringItems,
  getExpiryConfig,
};
