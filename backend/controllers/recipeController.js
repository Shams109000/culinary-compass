const Recipe = require('../models/Recipe');
const Pantry = require('../models/Pantry');
const { evaluateRecipeAgainstPantry } = require('../services/matchingService');

// @desc    Get all public recipes with search, filter, sort & pagination
// @route   GET /api/recipes
// @access  Public
const getRecipes = async (req, res, next) => {
  try {
    const { search, category, sort, page = 1, limit = 12 } = req.query;

    const query = { status: 'public' };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { title: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { 'ingredients.name': { $regex: term, $options: 'i' } },
      ];
    }

    let sortOptions = { createdAt: -1 };
    if (sort === 'popular') {
      sortOptions = { likes: -1 };
    } else if (sort === 'cookingTimeAsc') {
      sortOptions = { cookingTime: 1 };
    } else if (sort === 'cookingTimeDesc') {
      sortOptions = { cookingTime: -1 };
    } else if (sort === 'title') {
      sortOptions = { title: 1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Recipe.countDocuments(query);
    const recipes = await Recipe.find(query)
      .populate('user', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      recipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single recipe by ID (with pantry match context if authenticated)
// @route   GET /api/recipes/:id
// @access  Public (with optional auth)
const getRecipeById = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id).populate('user', 'name email');

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    // If recipe is private, only owner or admin can view
    if (recipe.status === 'private') {
      if (!req.user || (req.user._id.toString() !== recipe.user._id.toString() && req.user.role !== 'admin')) {
        return res.status(403).json({ success: false, message: 'This recipe is private' });
      }
    }

    let evaluatedRecipe = recipe.toObject();

    // If logged in, evaluate recipe against user's pantry
    if (req.user) {
      const pantryItems = await Pantry.find({ user: req.user._id });
      evaluatedRecipe = evaluateRecipeAgainstPantry(recipe, pantryItems);
      evaluatedRecipe.isLiked = recipe.likes.some(
        (id) => id.toString() === req.user._id.toString()
      );
    } else {
      evaluatedRecipe.isLiked = false;
    }

    res.status(200).json({
      success: true,
      recipe: evaluatedRecipe,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cook from My Fridge discovery algorithm
// @route   GET /api/recipes/from-fridge
// @access  Private
const getRecipesFromFridge = async (req, res, next) => {
  try {
    const { category, canCookNow, minMatch = 0 } = req.query;

    // 1. Fetch user's pantry
    const pantryItems = await Pantry.find({ user: req.user._id });

    if (pantryItems.length === 0) {
      return res.status(200).json({
        success: true,
        pantryEmpty: true,
        message: 'Your fridge is currently empty. Add ingredients to discover matching recipes!',
        totalPantryItems: 0,
        recipes: [],
      });
    }

    // 2. Query available recipes (public OR created by this user)
    const recipeQuery = {
      $or: [{ status: 'public' }, { user: req.user._id }],
    };

    if (category && category !== 'All') {
      recipeQuery.category = category;
    }

    const allRecipes = await Recipe.find(recipeQuery).populate('user', 'name email');

    // 3. Evaluate each recipe against pantry items
    let matchedRecipes = allRecipes.map((recipe) => {
      const evaluated = evaluateRecipeAgainstPantry(recipe, pantryItems);
      evaluated.isLiked = recipe.likes.some(
        (id) => id.toString() === req.user._id.toString()
      );
      return evaluated;
    });

    // 4. Filter by criteria
    if (canCookNow === 'true') {
      matchedRecipes = matchedRecipes.filter((r) => r.canCookNow);
    } else if (Number(minMatch) > 0) {
      matchedRecipes = matchedRecipes.filter((r) => r.matchPercentage >= Number(minMatch));
    } else {
      // By default show recipes with at least 1 matching ingredient
      matchedRecipes = matchedRecipes.filter((r) => r.matchingCount > 0);
    }

    // 5. Sort: highest match percentage first, then lowest missing count, then most likes
    matchedRecipes.sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount;
      }
      return b.likes.length - a.likes.length;
    });

    res.status(200).json({
      success: true,
      pantryEmpty: false,
      totalPantryItems: pantryItems.length,
      count: matchedRecipes.length,
      recipes: matchedRecipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's created recipes
// @route   GET /api/recipes/my
// @access  Private
const getMyRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.find({ user: req.user._id })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: recipes.length,
      recipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new recipe
// @route   POST /api/recipes
// @access  Private
const createRecipe = async (req, res, next) => {
  try {
    const {
      title,
      description,
      ingredients,
      instructions,
      image,
      category,
      cookingTime,
      servings,
      status,
    } = req.body;

    if (!title || !description || !category || !cookingTime) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, description, category, and cooking time',
      });
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one ingredient with name, quantity, and unit',
      });
    }

    if (!Array.isArray(instructions) || instructions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one instruction step',
      });
    }

    const newRecipe = await Recipe.create({
      user: req.user._id,
      title: title.trim(),
      description: description.trim(),
      ingredients: ingredients.map((i) => ({
        name: i.name.trim(),
        quantity: Number(i.quantity) || 1,
        unit: i.unit || 'pieces',
      })),
      instructions: instructions.map((s) => s.trim()).filter(Boolean),
      image: image && image.trim() ? image.trim() : 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80',
      category,
      cookingTime: Number(cookingTime),
      servings: Number(servings) || 2,
      status: status === 'private' ? 'private' : 'public',
      isGlobal: false,
    });

    const populated = await newRecipe.populate('user', 'name email');

    res.status(201).json({
      success: true,
      message: 'Recipe created successfully',
      recipe: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing recipe
// @route   PUT /api/recipes/:id
// @access  Private (author or admin)
const updateRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    if (
      recipe.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this recipe',
      });
    }

    const {
      title,
      description,
      ingredients,
      instructions,
      image,
      category,
      cookingTime,
      servings,
      status,
    } = req.body;

    if (title) recipe.title = title.trim();
    if (description) recipe.description = description.trim();
    if (category) recipe.category = category;
    if (cookingTime) recipe.cookingTime = Number(cookingTime);
    if (servings) recipe.servings = Number(servings);
    if (image) recipe.image = image.trim();
    if (status) recipe.status = status;

    if (Array.isArray(ingredients) && ingredients.length > 0) {
      recipe.ingredients = ingredients.map((i) => ({
        name: i.name.trim(),
        quantity: Number(i.quantity) || 1,
        unit: i.unit || 'pieces',
      }));
    }

    if (Array.isArray(instructions) && instructions.length > 0) {
      recipe.instructions = instructions.map((s) => s.trim()).filter(Boolean);
    }

    const updated = await recipe.save();
    const populated = await updated.populate('user', 'name email');

    res.status(200).json({
      success: true,
      message: 'Recipe updated successfully',
      recipe: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete recipe
// @route   DELETE /api/recipes/:id
// @access  Private (author or admin)
const deleteRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    if (
      recipe.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this recipe',
      });
    }

    await recipe.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Recipe deleted successfully',
      recipeId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Like a recipe
// @route   POST /api/recipes/:id/like
// @access  Private
const likeRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    const alreadyLiked = recipe.likes.some(
      (id) => id.toString() === req.user._id.toString()
    );

    if (alreadyLiked) {
      return res.status(400).json({
        success: false,
        message: 'You have already liked this recipe',
      });
    }

    recipe.likes.push(req.user._id);
    await recipe.save();

    res.status(200).json({
      success: true,
      message: 'Recipe liked',
      likesCount: recipe.likes.length,
      isLiked: true,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unlike a recipe
// @route   DELETE /api/recipes/:id/like
// @access  Private
const unlikeRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    recipe.likes = recipe.likes.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await recipe.save();

    res.status(200).json({
      success: true,
      message: 'Recipe unliked',
      likesCount: recipe.likes.length,
      isLiked: false,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecipes,
  getRecipeById,
  getRecipesFromFridge,
  getMyRecipes,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  likeRecipe,
  unlikeRecipe,
};
