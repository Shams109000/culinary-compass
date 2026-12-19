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
      console.log('[Server] Database is empty. Checking initial seed configuration...');
      try {
        const {
          getSeedUsers,
          seedPantryItems,
          seedShoppingItems,
          seedRecipes,
        } = require('./utils/seedData');
        const Pantry = require('./models/Pantry');
        const ShoppingList = require('./models/ShoppingList');
        const isProduction = process.env.NODE_ENV === 'production';

        let adminUser = await User.findOne({ role: 'admin' });
        let standardUser = await User.findOne({ email: 'user@culinarycompass.com' });
        let elenaUser = await User.findOne({ email: 'elena@culinarycompass.com' });

        if (userCount === 0) {
          const usersToCreate = getSeedUsers();
          const createdUsers = [];
          for (const u of usersToCreate) {
            const user = new User(u);
            await user.save();
            createdUsers.push(user);
          }

          adminUser = createdUsers.find((u) => u.role === 'admin') || adminUser;
          standardUser = createdUsers.find((u) => u.email === 'user@culinarycompass.com') || standardUser;
          elenaUser = createdUsers.find((u) => u.email === 'elena@culinarycompass.com') || elenaUser;
        }

        const primaryOwner = adminUser || standardUser || elenaUser;
        if (!primaryOwner) {
          console.warn('[Server] Skipping auto-priming because no admin or demo user is available.');
        } else {
          if (recipeCount === 0) {
            const recipesToInsert = seedRecipes.map((r, index) => {
              let owner = primaryOwner;
              if (!isProduction && adminUser && standardUser && elenaUser) {
                owner = index % 3 === 0 ? adminUser : index % 3 === 1 ? standardUser : elenaUser;
              }
              return {
                ...r,
                user: owner._id,
                likes: adminUser && index % 2 === 0 ? [adminUser._id] : [],
              };
            });
            await Recipe.insertMany(recipesToInsert);
          }

          if (!isProduction && standardUser) {
            const {
              toLocalDateKey,
              addDaysToDateKey,
              parseLocalDateKeyToDate,
            } = require('./config/expiryConfig');
            const {
              normalizePantryIngredientKey,
              normalizeUnitKey,
            } = require('./services/pantryBatchService');

            const pantryCount = await Pantry.countDocuments({ user: standardUser._id });
            if (pantryCount === 0) {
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
            }

            const shoppingCount = await ShoppingList.countDocuments({ user: standardUser._id });
            if (shoppingCount === 0) {
              const shoppingDocs = seedShoppingItems.map((item) => ({
                user: standardUser._id,
                ingredient: item.ingredient,
                quantity: item.quantity,
                unit: item.unit,
                completed: item.completed,
              }));
              await ShoppingList.insertMany(shoppingDocs);
            }
          }

          console.log('[Server] Database successfully primed with seed data.');
        }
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
