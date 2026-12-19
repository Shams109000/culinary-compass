const getSeedUsers = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const envAdminEmail = String(process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const envAdminPassword = String(process.env.SEED_ADMIN_PASSWORD || '').trim();

  const users = [];

  if (isProduction) {
    if (!envAdminEmail || !envAdminPassword) {
      console.warn(
        '[Seed] Warning: NODE_ENV is "production" and SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD is missing. Skipping admin user creation.'
      );
      return users;
    }

    users.push({
      name: 'Administrator',
      email: envAdminEmail,
      password: envAdminPassword, // Hashed by User pre-save hook
      role: 'admin',
      isEmailVerified: true,
    });
    return users;
  }

  // Development mode: prefer env vars if set, otherwise use dev-only fallbacks
  users.push(
    {
      name: 'Admin Chef',
      email: envAdminEmail || 'admin@culinarycompass.com',
      password: envAdminPassword || 'admin123', // Hashed by User pre-save hook
      role: 'admin',
      isEmailVerified: true,
    },
    {
      name: 'Chef Demo',
      email: 'user@culinarycompass.com',
      password: 'password123', // Hashed by User pre-save hook
      role: 'user',
      isEmailVerified: true,
    },
    {
      name: 'Elena Rostova',
      email: 'elena@culinarycompass.com',
      password: 'password123', // Hashed by User pre-save hook
      role: 'user',
      isEmailVerified: true,
    }
  );

  return users;
};

const seedUsers = getSeedUsers();

const seedPantryItems = [
  { ingredient: 'Egg', quantity: 6, unit: 'pieces', category: 'Eggs', expiryDays: 14 },
  { ingredient: 'Tomato', quantity: 4, unit: 'pieces', category: 'Vegetables', expiryDays: 5 },
  { ingredient: 'Onion', quantity: 3, unit: 'pieces', category: 'Vegetables', expiryDays: 10 },
  { ingredient: 'Garlic', quantity: 1, unit: 'bulb', category: 'Vegetables', expiryDays: 20 },
  { ingredient: 'Olive Oil', quantity: 500, unit: 'ml', category: 'Canned & Packaged Food', expiryDays: 180 },
  { ingredient: 'Cheddar Cheese', quantity: 200, unit: 'grams', category: 'Dairy Products', expiryDays: 8 },
  { ingredient: 'Pasta', quantity: 400, unit: 'grams', category: 'Grains & Cereals', expiryDays: 365 },
  { ingredient: 'Bell Pepper', quantity: 2, unit: 'pieces', category: 'Vegetables', expiryDays: 4 },
  { ingredient: 'Butter', quantity: 100, unit: 'grams', category: 'Dairy Products', expiryDays: 2 }, // Expiring soon!
  { ingredient: 'Milk', quantity: 250, unit: 'ml', category: 'Dairy Products', expiryDays: 1 }, // Expiring very soon!
  { ingredient: 'Salt', quantity: 500, unit: 'grams', category: 'Spices & Seasonings', expiryDays: 730 },
  { ingredient: 'Black Pepper', quantity: 50, unit: 'grams', category: 'Spices & Seasonings', expiryDays: 365 },
];

const seedShoppingItems = [
  { ingredient: 'Parmesan Cheese', quantity: 150, unit: 'grams', completed: false },
  { ingredient: 'Fresh Basil', quantity: 1, unit: 'bunch', completed: false },
  { ingredient: 'Avocado', quantity: 2, unit: 'pieces', completed: true },
];

const seedRecipes = [
  {
    title: 'Classic Fluffy Spanish Omelette',
    description: 'A comforting, golden-brown omelette packed with sautéed onions, diced tomatoes, and rich melted cheddar cheese.',
    image: 'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=1000&q=80',
    category: 'Breakfast',
    cookingTime: 15,
    servings: 2,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Egg', quantity: 3, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'piece' },
      { name: 'Tomato', quantity: 1, unit: 'piece' },
      { name: 'Cheddar Cheese', quantity: 50, unit: 'grams' },
      { name: 'Olive Oil', quantity: 1, unit: 'tbsp' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black Pepper', quantity: 0.25, unit: 'tsp' },
    ],
    instructions: [
      'Finely dice the onion and tomato.',
      'Crack eggs into a medium bowl, add salt and black pepper, and whisk vigorously until frothy.',
      'Heat olive oil in a non-stick skillet over medium heat. Sauté diced onions until translucent.',
      'Add diced tomatoes and stir for 1 minute.',
      'Pour whisked eggs evenly over the skillet. Cook for 3-4 minutes until edges set.',
      'Sprinkle shredded cheddar cheese over one half, fold the omelette, and serve warm.',
    ],
  },
  {
    title: 'Rustic Garlic & Tomato Spaghetti',
    description: 'An elegant Italian pantry staple bursting with sweet blistered tomatoes, fragrant toasted garlic, and premium olive oil.',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=1000&q=80',
    category: 'Dinner',
    cookingTime: 20,
    servings: 2,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Pasta', quantity: 250, unit: 'grams' },
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
      { name: 'Tomato', quantity: 3, unit: 'pieces' },
      { name: 'Olive Oil', quantity: 3, unit: 'tbsp' },
      { name: 'Salt', quantity: 1, unit: 'tsp' },
      { name: 'Parmesan Cheese', quantity: 40, unit: 'grams' }, // Missing in sample user pantry!
    ],
    instructions: [
      'Bring a large pot of salted water to a rolling boil and cook pasta al dente according to package instructions.',
      'Thinly slice the garlic and chop tomatoes into bite-sized chunks.',
      'In a wide skillet, heat olive oil over medium-low heat. Add garlic slices and gently sauté until golden and aromatic.',
      'Add chopped tomatoes and simmer for 6-8 minutes until sauce thickens and tomatoes break down.',
      'Drain pasta, reserving 1/4 cup pasta water.',
      'Toss pasta into skillet with sauce, stir vigorously, and top with freshly grated parmesan cheese.',
    ],
  },
  {
    title: 'Mediterranean Shakshuka with Feta',
    description: 'Poached eggs nestled in a spiced, bubbling bell pepper and tomato stew, garnished with herbs and creamy feta.',
    image: 'https://images.unsplash.com/photo-1590412200988-a436970781fa?auto=format&fit=crop&w=1000&q=80',
    category: 'Breakfast',
    cookingTime: 25,
    servings: 3,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Egg', quantity: 4, unit: 'pieces' },
      { name: 'Tomato', quantity: 4, unit: 'pieces' },
      { name: 'Bell Pepper', quantity: 1, unit: 'piece' },
      { name: 'Onion', quantity: 1, unit: 'piece' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      { name: 'Feta Cheese', quantity: 60, unit: 'grams' }, // Missing
    ],
    instructions: [
      'Heat olive oil in a skillet over medium heat. Add chopped onions and bell peppers, cooking until tender.',
      'Add minced garlic and cook for 1 minute until fragrant.',
      'Add chopped tomatoes and let simmer gently for 10-12 minutes until a rich sauce forms.',
      'Make small indentations in sauce with a spoon and gently crack an egg into each well.',
      'Cover skillet and cook on low heat for 5-8 minutes until egg whites are set and yolks remain runny.',
      'Crumble feta cheese over the top and serve immediately with crusty bread.',
    ],
  },
  {
    title: 'Creamy Garlic Butter Mushroom Toast',
    description: 'Crisp sourdough slices smothered with sautéed garlic butter mushrooms, cracked black pepper, and fresh parsley.',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1000&q=80',
    category: 'Quick Meals',
    cookingTime: 12,
    servings: 1,
    status: 'public',
    isGlobal: false,
    ingredients: [
      { name: 'Bread', quantity: 2, unit: 'slices' }, // Missing
      { name: 'Mushroom', quantity: 150, unit: 'grams' }, // Missing
      { name: 'Butter', quantity: 25, unit: 'grams' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Black Pepper', quantity: 0.5, unit: 'tsp' },
      { name: 'Salt', quantity: 0.25, unit: 'tsp' },
    ],
    instructions: [
      'Slice mushrooms evenly and mince garlic.',
      'Melt half the butter in a pan over high heat, add mushrooms without crowding, and sear until browned.',
      'Reduce heat to medium, add minced garlic and remaining butter, stirring until aromatic.',
      'Toast sourdough bread slices until golden brown.',
      'Spoon buttery garlic mushrooms over toasts and season generously with cracked black pepper.',
    ],
  },
  {
    title: 'Zesty Bell Pepper & Egg Scramble',
    description: 'A vibrant high-protein morning skillet featuring crisp bell peppers, sweet caramelized onions, and fluffy farm eggs.',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1000&q=80',
    category: 'Healthy',
    cookingTime: 10,
    servings: 1,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Egg', quantity: 2, unit: 'pieces' },
      { name: 'Bell Pepper', quantity: 1, unit: 'piece' },
      { name: 'Onion', quantity: 0.5, unit: 'piece' },
      { name: 'Butter', quantity: 10, unit: 'grams' },
      { name: 'Salt', quantity: 0.25, unit: 'tsp' },
    ],
    instructions: [
      'Thinly slice onion and bell pepper into strips.',
      'Melt butter in a non-stick pan over medium heat and sauté vegetables until slightly tender with a crisp bite.',
      'Whisk eggs in a bowl with a pinch of salt.',
      'Pour eggs into the pan and fold gently using a silicone spatula until soft curds form.',
      'Remove from heat immediately to retain creaminess and serve.',
    ],
  },
  {
    title: 'Golden Cheesy Garlic Bread',
    description: 'Crispy baguette layered with roasted garlic herb butter and an oozing blanket of melted cheddar and mozzarella.',
    image: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=1000&q=80',
    category: 'Snacks',
    cookingTime: 15,
    servings: 4,
    status: 'public',
    isGlobal: false,
    ingredients: [
      { name: 'Bread', quantity: 1, unit: 'loaf' }, // Missing
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
      { name: 'Butter', quantity: 50, unit: 'grams' },
      { name: 'Cheddar Cheese', quantity: 100, unit: 'grams' },
    ],
    instructions: [
      'Preheat oven to 200°C (400°F).',
      'Mix softened butter with minced garlic and a pinch of salt in a small bowl.',
      'Slice bread in half lengthwise and spread garlic butter generously on both halves.',
      'Top with a thick layer of shredded cheddar cheese.',
      'Bake for 10-12 minutes until cheese is bubbly and edges are toasted and crispy.',
    ],
  },
  {
    title: 'Fresh Garden Salad with Dijon Vinaigrette',
    description: 'A crisp, cleansing bowl of mixed garden greens, juicy tomatoes, sweet bell peppers, and homemade olive oil vinaigrette.',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1000&q=80',
    category: 'Vegetarian',
    cookingTime: 10,
    servings: 2,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Tomato', quantity: 2, unit: 'pieces' },
      { name: 'Bell Pepper', quantity: 1, unit: 'piece' },
      { name: 'Onion', quantity: 0.5, unit: 'piece' },
      { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      { name: 'Lemon Juice', quantity: 1, unit: 'tbsp' }, // Missing
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black Pepper', quantity: 0.25, unit: 'tsp' },
    ],
    instructions: [
      'Chop tomatoes and bell peppers into bite-sized wedges. Slice onions into paper-thin rings.',
      'In a small bowl, whisk olive oil, lemon juice, salt, and black pepper until emulsified.',
      'Combine all chopped vegetables in a large salad bowl.',
      'Drizzle vinaigrette dressing over vegetables, toss gently to coat, and serve crisp.',
    ],
  },
  {
    title: 'Lemon Herb Grilled Chicken Breast',
    description: 'Juicy, marinated chicken breasts seared with crushed garlic, fragrant herbs, and a squeeze of fresh citrus lemon.',
    image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=1000&q=80',
    category: 'Non-Vegetarian',
    cookingTime: 25,
    servings: 2,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Chicken Breast', quantity: 400, unit: 'grams' }, // Missing
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      { name: 'Lemon Juice', quantity: 2, unit: 'tbsp' }, // Missing
      { name: 'Salt', quantity: 1, unit: 'tsp' },
      { name: 'Black Pepper', quantity: 0.5, unit: 'tsp' },
    ],
    instructions: [
      'Pound chicken breasts to an even thickness of about 1/2 inch.',
      'In a bowl, mix olive oil, minced garlic, lemon juice, salt, and black pepper.',
      'Coat chicken breasts evenly in marinade and let rest for at least 10 minutes.',
      'Heat grill pan or heavy cast iron skillet over medium-high heat.',
      'Sear chicken for 5-6 minutes per side until golden and internal temperature reaches 74°C (165°F).',
      'Rest for 5 minutes before slicing against the grain.',
    ],
  },
  {
    title: 'Velvety Tomato Basil Bisque',
    description: 'A comforting, velvety pot of roasted tomato soup with sweet caramelized onions, roasted garlic, and finished with cream.',
    image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1000&q=80',
    category: 'Lunch',
    cookingTime: 30,
    servings: 3,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Tomato', quantity: 6, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'piece' },
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
      { name: 'Butter', quantity: 30, unit: 'grams' },
      { name: 'Milk', quantity: 100, unit: 'ml' },
      { name: 'Salt', quantity: 1, unit: 'tsp' },
      { name: 'Black Pepper', quantity: 0.5, unit: 'tsp' },
    ],
    instructions: [
      'Roughly chop tomatoes and onions.',
      'Melt butter in a large soup pot over medium heat, add onions and whole garlic cloves, cooking until softened.',
      'Add chopped tomatoes, salt, and pepper. Cover and simmer for 20 minutes until tomatoes break down.',
      'Use an immersion blender to puree the soup until completely smooth and velvety.',
      'Stir in milk, adjust seasoning, and simmer gently for 2 more minutes. Serve with warm bread.',
    ],
  },
  {
    title: 'Classic Vanilla French Toast',
    description: 'Golden-crusted brioche bread soaked in rich vanilla cinnamon egg custard and griddled with butter.',
    image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=1000&q=80',
    category: 'Desserts',
    cookingTime: 15,
    servings: 2,
    status: 'public',
    isGlobal: true,
    ingredients: [
      { name: 'Bread', quantity: 4, unit: 'slices' }, // Missing
      { name: 'Egg', quantity: 2, unit: 'pieces' },
      { name: 'Milk', quantity: 100, unit: 'ml' },
      { name: 'Butter', quantity: 20, unit: 'grams' },
      { name: 'Sugar', quantity: 1, unit: 'tbsp' }, // Missing
    ],
    instructions: [
      'In a shallow dish, whisk together eggs, milk, and sugar until blended.',
      'Melt butter on a skillet over medium heat.',
      'Dip bread slices into the egg mixture for 20 seconds on each side.',
      'Transfer bread to skillet and cook for 3-4 minutes per side until golden brown and puffy.',
      'Serve warm with a dust of powdered sugar or maple syrup.',
    ],
  },
  {
    title: 'Spicy Masala Egg Bhurji',
    description: 'A beloved Indian street-style scrambled egg delicacy packed with fiery green chillies, diced red onions, and ripe tomatoes.',
    image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=1000&q=80',
    category: 'Dinner',
    cookingTime: 12,
    servings: 2,
    status: 'public',
    isGlobal: false,
    ingredients: [
      { name: 'Egg', quantity: 3, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'piece' },
      { name: 'Tomato', quantity: 1, unit: 'piece' },
      { name: 'Butter', quantity: 15, unit: 'grams' },
      { name: 'Salt', quantity: 0.5, unit: 'tsp' },
      { name: 'Black Pepper', quantity: 0.25, unit: 'tsp' },
    ],
    instructions: [
      'Heat butter in a kadai or pan over medium flame.',
      'Add finely chopped onions and sauté until translucent.',
      'Add diced tomatoes, salt, and black pepper. Sauté until tomatoes soften and release aroma.',
      'Crack eggs directly into the pan or whisk beforehand.',
      'Stir vigorously to scramble, breaking into moist, spiced curds for 2-3 minutes.',
      'Garnish with coriander leaves and serve hot with toasted pav or flatbread.',
    ],
  },
];

module.exports = {
  seedUsers,
  getSeedUsers,
  seedPantryItems,
  seedShoppingItems,
  seedRecipes,
};
