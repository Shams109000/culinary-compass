const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Pantry = require('../models/Pantry');
const ShoppingList = require('../models/ShoppingList');
const { deleteLocalRecipeImage } = require('../utils/fileCleanup');

// @desc    Get dashboard statistics for admin
// @route   GET /api/admin/stats
// @access  Private/Admin
const getAdminStats = async (req, res, next) => {
  try {
    const [totalUsers, totalRecipes, totalPantryItems, totalShoppingItems] = await Promise.all([
      User.countDocuments(),
      Recipe.countDocuments(),
      Pantry.countDocuments({ isDepleted: { $ne: true }, quantity: { $gt: 0 } }),
      ShoppingList.countDocuments(),
    ]);

    // Aggregate category counts
    const categoryStats = await Recipe.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Aggregate total likes
    const allRecipes = await Recipe.find({}, 'likes');
    const totalLikes = allRecipes.reduce((acc, r) => acc + (r.likes ? r.likes.length : 0), 0);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalRecipes,
        totalPantryItems,
        totalShoppingItems,
        totalLikes,
        categoryStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered users
// @route   GET /api/admin/users
// @access  Private/Admin
const getAdminUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password -favorites').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all recipes with admin details
// @route   GET /api/admin/recipes
// @access  Private/Admin
const getAdminRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.find()
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: recipes.length,
      recipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete recipe as admin
// @route   DELETE /api/admin/recipes/:id
// @access  Private/Admin
const deleteAdminRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    const oldImage = recipe.image;
    await recipe.deleteOne();
    await User.updateMany({ favorites: recipe._id }, { $pull: { favorites: recipe._id } });
    await deleteLocalRecipeImage(oldImage);

    res.status(200).json({
      success: true,
      message: 'Recipe removed by moderator',
      recipeId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle recipe global/official status
// @route   PATCH /api/admin/recipes/:id/toggle-global
// @access  Private/Admin
const toggleRecipeGlobal = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    recipe.isGlobal = !recipe.isGlobal;
    const updated = await recipe.save();

    res.status(200).json({
      success: true,
      message: `Recipe marked as ${updated.isGlobal ? 'Official Global' : 'Standard'}`,
      isGlobal: updated.isGlobal,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAdminUsers,
  getAdminRecipes,
  deleteAdminRecipe,
  toggleRecipeGlobal,
};
