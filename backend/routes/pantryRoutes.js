const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/pantryController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getPantryItems)
  .post(addPantryItem)
  .delete(clearAllPantryItems);

router.get('/expiring', getExpiringItems);
router.get('/expiry-config', getExpiryConfig);
router.post('/consume', consumePantryIngredient);
router.post('/consume-recipe', consumeRecipeIngredients);

router.route('/:id')
  .put(updatePantryItem)
  .delete(deletePantryItem);

router.patch('/:id/adjust', adjustPantryQuantity);

module.exports = router;
