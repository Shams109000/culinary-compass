const express = require('express');
const router = express.Router();
const {
  getRecipes,
  getRecipeById,
  getRecipesFromFridge,
  getMyRecipes,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  likeRecipe,
  unlikeRecipe,
} = require('../controllers/recipeController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.route('/')
  .get(getRecipes)
  .post(protect, createRecipe);

router.get('/from-fridge', protect, getRecipesFromFridge);
router.get('/my', protect, getMyRecipes);

router.route('/:id')
  .get(optionalAuth, getRecipeById)
  .put(protect, updateRecipe)
  .delete(protect, deleteRecipe);

router.route('/:id/like')
  .post(protect, likeRecipe)
  .delete(protect, unlikeRecipe);

module.exports = router;
