const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const app = require('./app');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const Recipe = require('./models/Recipe');
const runSeed = require('./utils/seedRunner');
const { verifySmtpConnection } = require('./services/emailService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect to Database
    await connectDB();

    // 2. Check if DB needs automatic priming
    const userCount = await User.countDocuments();
    const recipeCount = await Recipe.countDocuments();

    if (userCount === 0 || recipeCount === 0) {
      console.log('[Server] Database is empty. Priming with initial seed data...');
      // Note: seedRunner will handle seeding
      try {
        const {
          seedUsers,
          seedPantryItems,
          seedShoppingItems,
          seedRecipes,
        } = require('./utils/seedData');
        const Pantry = require('./models/Pantry');
        const ShoppingList = require('./models/ShoppingList');

        const createdUsers = [];
        for (const u of seedUsers) {
          const user = new User(u);
          await user.save();
          createdUsers.push(user);
        }

        const adminUser = createdUsers.find((u) => u.role === 'admin');
        const standardUser = createdUsers.find((u) => u.email === 'user@culinarycompass.com');
        const elenaUser = createdUsers.find((u) => u.email === 'elena@culinarycompass.com');

        const recipesToInsert = seedRecipes.map((r, index) => ({
          ...r,
          user: index % 3 === 0 ? adminUser._id : index % 3 === 1 ? standardUser._id : elenaUser._id,
          likes: index % 2 === 0 ? [adminUser._id] : [],
        }));
        await Recipe.insertMany(recipesToInsert);

        const {
          toLocalDateKey,
          addDaysToDateKey,
          parseLocalDateKeyToDate,
        } = require('./config/expiryConfig');
        const {
          normalizePantryIngredientKey,
          normalizeUnitKey,
        } = require('./services/pantryBatchService');

        const todayKey = toLocalDateKey(new Date());
        const pantryDocs = seedPantryItems.map((item) => {
          const expiryDateKey = addDaysToDateKey(todayKey, item.expiryDays);
          return {
            user: standardUser._id,
            ingredient: item.ingredient,
            normalizedIngredient: normalizePantryIngredientKey(item.ingredient),
            quantity: item.quantity,
            unit: item.unit,
            unitNormalized: normalizeUnitKey(item.unit),
            category: item.category,
            storageType: 'refrigerated',
            isOpened: false,
            addedDate: todayKey,
            expiryDate: parseLocalDateKeyToDate(expiryDateKey),
            expiryDateKey,
            isDepleted: false,
          };
        });
        await Pantry.insertMany(pantryDocs);

        const shoppingDocs = seedShoppingItems.map((item) => ({
          user: standardUser._id,
          ingredient: item.ingredient,
          quantity: item.quantity,
          unit: item.unit,
          completed: item.completed,
        }));
        await ShoppingList.insertMany(shoppingDocs);

        console.log('[Server] Database successfully primed with seed data.');
      } catch (seedErr) {
        console.error('[Server] Warning: Auto-priming failed:', seedErr.message);
      }
    }

    // 3. Start listening
    const server = app.listen(PORT, () => {
      console.log(`[Culinary Compass API] Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      console.log(`[Culinary Compass API] Health check: http://localhost:${PORT}/api/health`);
      if (process.env.NODE_ENV !== 'production') {
        verifySmtpConnection();
      }
    });

    // Graceful shutdown handling
    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received. Closing HTTP server...');
      server.close(() => {
        console.log('HTTP server closed.');
      });
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
