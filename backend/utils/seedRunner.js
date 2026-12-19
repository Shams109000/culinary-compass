const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Pantry = require('../models/Pantry');
const ShoppingList = require('../models/ShoppingList');

const {
  toLocalDateKey,
  addDaysToDateKey,
  parseLocalDateKeyToDate,
} = require('../config/expiryConfig');
const {
  normalizePantryIngredientKey,
  normalizeUnitKey,
} = require('../services/pantryBatchService');

const {
  getSeedUsers,
  seedPantryItems,
  seedShoppingItems,
  seedRecipes,
} = require('./seedData');

const runSeed = async () => {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    const isProduction = process.env.NODE_ENV === 'production';
    const envAdminEmail = String(process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();

    // --------------------------------------------------
    // 1. CHECK WHETHER SEED DATA ALREADY EXISTS
    // --------------------------------------------------

    const existingCheckFilters = [{ role: 'admin' }];
    if (envAdminEmail) {
      existingCheckFilters.push({ email: envAdminEmail });
    }

    const existingUser = await User.findOne({ $or: existingCheckFilters });

    if (existingUser) {
      console.log('\n[Seed] Seed data already exists.');
      console.log('[Seed] Nothing was changed.');
      console.log('[Seed] If you want to reset the database, do it manually.');
      await disconnectDB();
      process.exit(0);
    }

    // --------------------------------------------------
    // 2. CREATE USERS
    // --------------------------------------------------

    const usersToCreate = getSeedUsers();
    if (usersToCreate.length === 0) {
      console.warn('[Seed] No seed users configured for this environment. Skipping seeding.');
      await disconnectDB();
      process.exit(0);
    }

    console.log('[Seed] Creating users...');

    const createdUsers = [];

    for (const userData of usersToCreate) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
    }

    const adminUser = createdUsers.find((u) => u.role === 'admin');
    const standardUser = createdUsers.find((u) => u.email === 'user@culinarycompass.com');
    const elenaUser = createdUsers.find((u) => u.email === 'elena@culinarycompass.com');

    console.log(`[Seed] Created ${createdUsers.length} user(s).`);

    // --------------------------------------------------
    // 3. CREATE RECIPES
    // --------------------------------------------------

    const primaryOwner = adminUser || standardUser || elenaUser;
    if (!primaryOwner) {
      console.warn('[Seed] No owner user available to assign seeded recipes. Skipping recipe seeding.');
      await disconnectDB();
      process.exit(0);
    }

    console.log('[Seed] Creating recipes...');

    const recipesToInsert = seedRecipes.map((recipe, index) => {
      let creator = primaryOwner;
      if (!isProduction && adminUser && standardUser && elenaUser) {
        creator =
          index % 3 === 0
            ? adminUser
            : index % 3 === 1
              ? standardUser
              : elenaUser;
      }

      const likes = [];
      if (adminUser && index % 2 === 0) {
        likes.push(adminUser._id);
      }
      if (!isProduction && standardUser && index % 3 === 0) {
        likes.push(standardUser._id);
      }

      return {
        ...recipe,
        user: creator._id,
        likes,
      };
    });

    const insertedRecipes = await Recipe.insertMany(recipesToInsert);
    console.log(`[Seed] Successfully seeded ${insertedRecipes.length} recipes.`);

    // --------------------------------------------------
    // 4 & 5. CREATE DEMO PANTRY & SHOPPING LIST (DEV ONLY)
    // --------------------------------------------------

    if (!isProduction && standardUser) {
      console.log('[Seed] Populating digital pantry for development demo user...');

      const todayKey = toLocalDateKey(new Date());

      const pantryDocs = seedPantryItems.map((item) => {
        const expiryDateKey = addDaysToDateKey(todayKey, item.expiryDays);
        const expiryDate = parseLocalDateKeyToDate(expiryDateKey);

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
          expiryDate,
          expiryDateKey,
          isDepleted: false,
        };
      });

      await Pantry.insertMany(pantryDocs);
      console.log(`[Seed] Seeded ${pantryDocs.length} pantry items.`);

      console.log('[Seed] Populating shopping list...');

      const shoppingDocs = seedShoppingItems.map((item) => ({
        user: standardUser._id,
        ingredient: item.ingredient,
        quantity: item.quantity,
        unit: item.unit,
        completed: item.completed,
      }));

      await ShoppingList.insertMany(shoppingDocs);
      console.log(`[Seed] Seeded ${shoppingDocs.length} shopping list items.`);
    }

    // --------------------------------------------------
    // 6. SUCCESS
    // --------------------------------------------------

    console.log('\n=========================================');
    console.log(' SEED COMPLETED SUCCESSFULLY!');
    if (adminUser) console.log(` Admin seeded: ${adminUser.email}`);
    if (!isProduction && standardUser) console.log(` Demo user seeded: ${standardUser.email}`);
    console.log('=========================================\n');

    await disconnectDB();
    process.exit(0);

  } catch (error) {
    console.error('\n[Seed] Error seeding database:', error);

    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error(
        '[Seed] Error disconnecting:',
        disconnectError.message
      );
    }

    process.exit(1);
  }
};

if (require.main === module) {
  runSeed();
}

module.exports = runSeed;