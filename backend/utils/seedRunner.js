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
  seedUsers,
  seedPantryItems,
  seedShoppingItems,
  seedRecipes,
} = require('./seedData');

const runSeed = async () => {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    // --------------------------------------------------
    // 1. CHECK WHETHER SEED DATA ALREADY EXISTS
    // --------------------------------------------------

    const existingUser = await User.findOne({
      $or: [
        { email: 'shamsalam0341@gmail.com' },
        { email: 'admin@culinarycompass.com' },
        { role: 'admin' },
      ],
    });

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

    console.log('[Seed] Creating users...');

    const createdUsers = [];

    for (const userData of seedUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
    }

    const adminUser = createdUsers.find(
      (u) => u.role === 'admin'
    );

    const standardUser = createdUsers.find(
      (u) => u.email === 'user@culinarycompass.com'
    );

    const elenaUser = createdUsers.find(
      (u) => u.email === 'elena@culinarycompass.com'
    );

    console.log(
      `[Seed] Created ${createdUsers.length} users.`
    );

    // --------------------------------------------------
    // 3. CREATE RECIPES
    // --------------------------------------------------

    console.log('[Seed] Creating recipes...');

    const recipesToInsert = seedRecipes.map((recipe, index) => {
      const creator =
        index % 3 === 0
          ? adminUser
          : index % 3 === 1
            ? standardUser
            : elenaUser;

      const likes = [];

      if (index % 2 === 0) {
        likes.push(adminUser._id);
      }

      if (index % 3 === 0) {
        likes.push(standardUser._id);
      }

      return {
        ...recipe,
        user: creator._id,
        likes,
      };
    });

    const insertedRecipes = await Recipe.insertMany(
      recipesToInsert
    );

    console.log(
      `[Seed] Successfully seeded ${insertedRecipes.length} recipes.`
    );

    // --------------------------------------------------
    // 4. CREATE PANTRY ITEMS
    // --------------------------------------------------

    console.log(
      '[Seed] Populating digital pantry for standard user...'
    );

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

    console.log(
      `[Seed] Seeded ${pantryDocs.length} pantry items.`
    );

    // --------------------------------------------------
    // 5. CREATE SHOPPING LIST
    // --------------------------------------------------

    console.log('[Seed] Populating shopping list...');

    const shoppingDocs = seedShoppingItems.map((item) => ({
      user: standardUser._id,
      ingredient: item.ingredient,
      quantity: item.quantity,
      unit: item.unit,
      completed: item.completed,
    }));

    await ShoppingList.insertMany(shoppingDocs);

    console.log(
      `[Seed] Seeded ${shoppingDocs.length} shopping list items.`
    );

    // --------------------------------------------------
    // 6. SUCCESS
    // --------------------------------------------------

    console.log('\n=========================================');
    console.log(' SEED COMPLETED SUCCESSFULLY! 🎉');
    console.log('=========================================');
    console.log(' Admin: shamsalam0341@gmail.com / admin123');
    console.log(' User:  user@culinarycompass.com / password123');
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