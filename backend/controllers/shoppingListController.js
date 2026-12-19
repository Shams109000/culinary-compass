const ShoppingList = require('../models/ShoppingList');
const {
  MAX_SEARCH_LENGTH,
  MAX_INGREDIENT_LENGTH,
  buildSafeRegexQuery,
} = require('../utils/regexHelpers');

// @desc    Get shopping list items for user
// @route   GET /api/shopping-list
// @access  Private
const getShoppingList = async (req, res, next) => {
  try {
    const query = { user: req.user._id };
    const { search } = req.query;

    if (search && typeof search === 'string' && search.trim()) {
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

    const items = await ShoppingList.find(query).sort({
      completed: 1,
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add single item to shopping list
// @route   POST /api/shopping-list
// @access  Private
const addShoppingItem = async (req, res, next) => {
  try {
    const { ingredient, quantity, unit } = req.body;

    if (!ingredient || typeof ingredient !== 'string' || !ingredient.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ingredient name is required',
      });
    }

    const trimmedIngredient = ingredient.trim();
    if (trimmedIngredient.length > MAX_INGREDIENT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Ingredient name must be ${MAX_INGREDIENT_LENGTH} characters or less`,
      });
    }

    // Check if ingredient already exists in pending list (with escaped literal regex)
    const exactIngredientRegex = buildSafeRegexQuery(trimmedIngredient, {
      exact: true,
      maxLength: MAX_INGREDIENT_LENGTH,
    });
    const existing = await ShoppingList.findOne({
      user: req.user._id,
      ingredient: exactIngredientRegex,
      completed: false,
    });

    if (existing) {
      existing.quantity += Number(quantity) || 1;
      if (unit) existing.unit = unit;
      const updated = await existing.save();
      return res.status(200).json({
        success: true,
        message: `Updated quantity for ${updated.ingredient}`,
        item: updated,
      });
    }

    const item = await ShoppingList.create({
      user: req.user._id,
      ingredient: trimmedIngredient,
      quantity: Number(quantity) || 1,
      unit: unit || 'pieces',
      completed: false,
    });

    res.status(201).json({
      success: true,
      message: 'Item added to shopping list',
      item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Batch add missing ingredients from recipe to shopping list
// @route   POST /api/shopping-list/batch
// @access  Private
const batchAddShoppingItems = async (req, res, next) => {
  try {
    const { items } = req.body; // Array of { name or ingredient, quantity, unit }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of items to add',
      });
    }

    const addedOrUpdated = [];

    for (const rawItem of items) {
      const name = String(rawItem.name || rawItem.ingredient || '').trim().slice(0, MAX_INGREDIENT_LENGTH);
      if (!name) continue;

      const qty = Number(rawItem.quantity) || 1;
      const unit = rawItem.unit || 'pieces';

      // Check for existing uncompleted item using escaped literal regex
      const exactIngredientRegex = buildSafeRegexQuery(name, {
        exact: true,
        maxLength: MAX_INGREDIENT_LENGTH,
      });
      const existing = await ShoppingList.findOne({
        user: req.user._id,
        ingredient: exactIngredientRegex,
        completed: false,
      });

      if (existing) {
        existing.quantity += qty;
        await existing.save();
        addedOrUpdated.push(existing);
      } else {
        const created = await ShoppingList.create({
          user: req.user._id,
          ingredient: name,
          quantity: qty,
          unit,
          completed: false,
        });
        addedOrUpdated.push(created);
      }
    }

    res.status(200).json({
      success: true,
      message: `Added ${addedOrUpdated.length} items to shopping list`,
      count: addedOrUpdated.length,
      items: addedOrUpdated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update shopping item (e.g. toggle completed, edit quantity)
// @route   PUT /api/shopping-list/:id
// @access  Private
const updateShoppingItem = async (req, res, next) => {
  try {
    const item = await ShoppingList.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { ingredient, quantity, unit, completed } = req.body;

    if (ingredient !== undefined) item.ingredient = ingredient.trim();
    if (quantity !== undefined) item.quantity = Math.max(0, Number(quantity));
    if (unit !== undefined) item.unit = unit;
    if (completed !== undefined) item.completed = Boolean(completed);

    const updated = await item.save();

    res.status(200).json({
      success: true,
      message: 'Item updated',
      item: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete single shopping item
// @route   DELETE /api/shopping-list/:id
// @access  Private
const deleteShoppingItem = async (req, res, next) => {
  try {
    const item = await ShoppingList.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Item removed from shopping list',
      itemId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear all completed items
// @route   DELETE /api/shopping-list/completed/clear
// @access  Private
const clearCompletedItems = async (req, res, next) => {
  try {
    const result = await ShoppingList.deleteMany({
      user: req.user._id,
      completed: true,
    });

    res.status(200).json({
      success: true,
      message: `Cleared ${result.deletedCount} completed items`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getShoppingList,
  addShoppingItem,
  batchAddShoppingItems,
  updateShoppingItem,
  deleteShoppingItem,
  clearCompletedItems,
};
