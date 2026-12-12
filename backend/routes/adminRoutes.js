const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  getAdminUsers,
  getAdminRecipes,
  deleteAdminRecipe,
  toggleRecipeGlobal,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');

// All admin routes require valid login AND admin role
router.use(protect, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/users', getAdminUsers);
router.get('/recipes', getAdminRecipes);
router.delete('/recipes/:id', deleteAdminRecipe);
router.patch('/recipes/:id/toggle-global', toggleRecipeGlobal);

module.exports = router;
