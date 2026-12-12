const express = require('express');
const router = express.Router();
const {
  getShoppingList,
  addShoppingItem,
  batchAddShoppingItems,
  updateShoppingItem,
  deleteShoppingItem,
  clearCompletedItems,
} = require('../controllers/shoppingListController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getShoppingList)
  .post(addShoppingItem);

router.post('/batch', batchAddShoppingItems);
router.delete('/completed/clear', clearCompletedItems);

router.route('/:id')
  .put(updateShoppingItem)
  .delete(deleteShoppingItem);

module.exports = router;
