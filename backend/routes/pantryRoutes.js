const express = require('express');
const router = express.Router();
const {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  adjustPantryQuantity,
  deletePantryItem,
  getExpiringItems,
} = require('../controllers/pantryController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getPantryItems)
  .post(addPantryItem);

router.get('/expiring', getExpiringItems);

router.route('/:id')
  .put(updatePantryItem)
  .delete(deletePantryItem);

router.patch('/:id/adjust', adjustPantryQuantity);

module.exports = router;
