const Pantry = require('../models/Pantry');

// @desc    Get all pantry items for logged-in user with optional search & category filter
// @route   GET /api/pantry
// @access  Private
const getPantryItems = async (req, res, next) => {
  try {
    const { search, category, sort } = req.query;
    const query = { user: req.user._id };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search) {
      query.ingredient = { $regex: search.trim(), $options: 'i' };
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'expiry') {
      sortOption = { expiryDate: 1 };
    } else if (sort === 'name') {
      sortOption = { ingredient: 1 };
    } else if (sort === 'quantity') {
      sortOption = { quantity: -1 };
    }

    const items = await Pantry.find(query).sort(sortOption);

    // Compute status flags for frontend
    const now = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(now.getDate() + 3);

    const formattedItems = items.map((doc) => {
      const item = doc.toObject();
      let expiryStatus = 'good';
      let daysLeft = null;

      if (item.expiryDate) {
        const exp = new Date(item.expiryDate);
        const diffTime = exp.getTime() - now.getTime();
        daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (daysLeft < 0) {
          expiryStatus = 'expired';
        } else if (daysLeft <= 3) {
          expiryStatus = 'expiring-soon';
        }
      }

      return {
        ...item,
        expiryStatus,
        daysLeft,
      };
    });

    res.status(200).json({
      success: true,
      count: formattedItems.length,
      items: formattedItems,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a new pantry item
// @route   POST /api/pantry
// @access  Private
const addPantryItem = async (req, res, next) => {
  try {
    const { ingredient, quantity, unit, category, expiryDate } = req.body;

    if (!ingredient || !ingredient.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Ingredient name is required',
      });
    }

    // Check if user already has this exact ingredient
    const existing = await Pantry.findOne({
      user: req.user._id,
      ingredient: { $regex: `^${ingredient.trim()}$`, $options: 'i' },
    });

    if (existing) {
      // If it exists, we can increment quantity
      existing.quantity += Number(quantity) || 1;
      if (unit) existing.unit = unit;
      if (category) existing.category = category;
      if (expiryDate) existing.expiryDate = expiryDate;
      const updated = await existing.save();
      return res.status(200).json({
        success: true,
        message: `Updated quantity for ${updated.ingredient}`,
        item: updated,
      });
    }

    const newItem = await Pantry.create({
      user: req.user._id,
      ingredient: ingredient.trim(),
      quantity: Number(quantity) || 1,
      unit: unit || 'pieces',
      category: category || 'Produce',
      expiryDate: expiryDate || null,
    });

    res.status(201).json({
      success: true,
      message: 'Ingredient added to kitchen inventory',
      item: newItem,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a pantry item
// @route   PUT /api/pantry/:id
// @access  Private
const updatePantryItem = async (req, res, next) => {
  try {
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry item not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this item' });
    }

    const { ingredient, quantity, unit, category, expiryDate } = req.body;

    if (ingredient !== undefined) item.ingredient = ingredient.trim();
    if (quantity !== undefined) item.quantity = Math.max(0, Number(quantity));
    if (unit !== undefined) item.unit = unit;
    if (category !== undefined) item.category = category;
    if (expiryDate !== undefined) item.expiryDate = expiryDate ? new Date(expiryDate) : null;

    const updated = await item.save();

    res.status(200).json({
      success: true,
      message: 'Pantry item updated',
      item: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Adjust quantity (+1 or -1 or custom delta)
// @route   PATCH /api/pantry/:id/adjust
// @access  Private
const adjustPantryQuantity = async (req, res, next) => {
  try {
    const { delta } = req.body; // e.g. +1, -1
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry item not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const newQty = item.quantity + (Number(delta) || 0);

    if (newQty <= 0) {
      // Auto-remove or zero out
      await Pantry.findByIdAndDelete(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Item quantity reached 0 and was removed from pantry',
        deleted: true,
        itemId: req.params.id,
      });
    }

    item.quantity = newQty;
    const updated = await item.save();

    res.status(200).json({
      success: true,
      message: 'Quantity adjusted',
      item: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a pantry item
// @route   DELETE /api/pantry/:id
// @access  Private
const deletePantryItem = async (req, res, next) => {
  try {
    const item = await Pantry.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Pantry item not found' });
    }

    if (item.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Item removed from pantry',
      itemId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get expiring soon items (within 3 days)
// @route   GET /api/pantry/expiring
// @access  Private
const getExpiringItems = async (req, res, next) => {
  try {
    const now = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(now.getDate() + 3);

    const items = await Pantry.find({
      user: req.user._id,
      expiryDate: { $lte: threeDaysFromNow, $ne: null },
    }).sort({ expiryDate: 1 });

    res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  adjustPantryQuantity,
  deletePantryItem,
  getExpiringItems,
};
