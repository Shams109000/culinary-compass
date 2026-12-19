const express = require('express');
const router = express.Router();
const {
  getRecipes,
  getRecipeById,
  getRecipesFromFridge,
  getMyRecipes,
  getFavoriteRecipes,
  addFavoriteRecipe,
  removeFavoriteRecipe,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  likeRecipe,
  unlikeRecipe,
  uploadRecipeImageHandler,
  getRecipeUploadSignature,
} = require('../controllers/recipeController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { uploadRecipeImage } = require('../middleware/uploadMiddleware');

router.get('/upload-signature', protect, getRecipeUploadSignature);
router.post('/upload-image', protect, uploadRecipeImage, uploadRecipeImageHandler);

router.route('/')
  .get(optionalAuth, getRecipes)
  .post(protect, createRecipe);

router.get('/from-fridge', protect, getRecipesFromFridge);
router.get('/my', protect, getMyRecipes);
router.get('/favorites', protect, getFavoriteRecipes);

router.route('/:id')
  .get(optionalAuth, getRecipeById)
  .put(protect, updateRecipe)
  .delete(protect, deleteRecipe);

router.route('/:id/like')
  .post(protect, likeRecipe)
  .delete(protect, unlikeRecipe);

router.route('/:id/favorite')
  .post(protect, addFavoriteRecipe)
  .delete(protect, removeFavoriteRecipe);

module.exports = router;
