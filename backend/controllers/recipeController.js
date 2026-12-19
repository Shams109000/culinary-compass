const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const Pantry = require('../models/Pantry');
const User = require('../models/User');
const {
  evaluateRecipeAgainstPantry,
  normalizeIngredient,
} = require('../services/matchingService');
const {
  MAX_SEARCH_LENGTH,
  MAX_INGREDIENT_LENGTH,
  escapeRegex,
  buildSafeRegexQuery,
} = require('../utils/regexHelpers');
const {
  isValidRecipeImageValue,
  normalizeRecipeImage,
  deleteLocalRecipeImage,
} = require('../utils/fileCleanup');
const {
  isCloudinaryConfigured,
  getUploadSignature,
} = require('../config/cloudinary');

const getUserFavoriteIdSet = async (userId) => {
  if (!userId) return new Set();
  const userDoc = await User.findById(userId).select('favorites');
  return new Set((userDoc?.favorites || []).map((favId) => favId.toString()));
};

const attachUserRecipeFlags = (recipeObj, user, favoriteIdSet) => {
  const userIdStr = user?._id?.toString();
  return {
    ...recipeObj,
    isLiked: userIdStr
      ? Array.isArray(recipeObj.likes) && recipeObj.likes.some((id) => id.toString() === userIdStr)
      : false,
    isFavorited: userIdStr ? favoriteIdSet.has(recipeObj._id.toString()) : false,
  };
};

// @desc    Generate signed parameters for direct browser-to-Cloudinary recipe image upload
// @route   GET /api/recipes/upload-signature
// @access  Private
const getRecipeUploadSignature = (req, res, next) => {
  try {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'CLOUDINARY_NOT_CONFIGURED',
        message: 'Cloudinary upload is not configured on the server.',
      });
    }

    const signaturePayload = getUploadSignature();
    return res.status(200).json({
      success: true,
      ...signaturePayload,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload a recipe image file (local development fallback)
// @route   POST /api/recipes/upload-image
// @access  Private
const uploadRecipeImageHandler = (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please select an image file to upload.',
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Recipe image uploaded successfully!',
    imageUrl: `/uploads/recipes/${req.file.filename}`,
  });
};

// @desc    Get all public recipes with search, ingredient filter, category, sort & pagination
// @route   GET /api/recipes
// @access  Public
const getRecipes = async (req, res, next) => {
  try {
    const { search, category, sort, ingredients, page = 1, limit = 12 } = req.query;

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 12));
    const skip = (parsedPage - 1) * parsedLimit;

    const query = { status: 'public' };
    const andConditions = [];

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search && typeof search === 'string' && search.trim()) {
      if (search.trim().length > MAX_SEARCH_LENGTH) {
        return res.status(400).json({
          success: false,
          message: `Search query must be ${MAX_SEARCH_LENGTH} characters or less`,
        });
      }
      const safeSearchRegex = buildSafeRegexQuery(search);
      if (safeSearchRegex) {
        andConditions.push({
          $or: [
            { title: safeSearchRegex },
            { description: safeSearchRegex },
            { 'ingredients.name': safeSearchRegex },
          ],
        });
      }
    }

    if (ingredients && typeof ingredients === 'string' && ingredients.trim()) {
      if (ingredients.trim().length > MAX_SEARCH_LENGTH * 2) {
        return res.status(400).json({
          success: false,
          message: 'Ingredients filter exceeds maximum allowed length',
        });
      }

      const rawTerms = ingredients
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 25);

      const ingredientOrClauses = [];
      for (const term of rawTerms) {
        const bounded = term.slice(0, MAX_INGREDIENT_LENGTH);
        const normalized = normalizeIngredient(bounded);
        const candidatePatterns = Array.from(new Set([bounded, normalized].filter(Boolean)));

        for (const candidate of candidatePatterns) {
          ingredientOrClauses.push({
            'ingredients.name': { $regex: escapeRegex(candidate), $options: 'i' },
          });
        }
      }

      if (ingredientOrClauses.length > 0) {
        andConditions.push({ $or: ingredientOrClauses });
      }
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const total = await Recipe.countDocuments(query);
    let recipes;

    if (sort === 'popular') {
      recipes = await Recipe.aggregate([
        { $match: query },
        {
          $addFields: {
            likesCount: { $size: { $ifNull: ['$likes', []] } },
          },
        },
        { $sort: { likesCount: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: parsedLimit },
        {
          $lookup: {
            from: User.collection.name,
            localField: 'user',
            foreignField: '_id',
            pipeline: [{ $project: { name: 1, email: 1 } }],
            as: 'user',
          },
        },
        {
          $unwind: {
            path: '$user',
            preserveNullAndEmptyArrays: true,
          },
        },
        { $project: { likesCount: 0 } },
      ]);
    } else {
      let sortOptions = { createdAt: -1 };
      if (sort === 'newest') {
        sortOptions = { createdAt: -1 };
      } else if (sort === 'rating') {
        sortOptions = { rating: -1, createdAt: -1 };
      } else if (sort === 'cookingTimeAsc') {
        sortOptions = { cookingTime: 1, createdAt: -1 };
      } else if (sort === 'cookingTimeDesc') {
        sortOptions = { cookingTime: -1, createdAt: -1 };
      } else if (sort === 'title') {
        sortOptions = { title: 1 };
      }

      recipes = await Recipe.find(query)
        .populate('user', 'name email')
        .sort(sortOptions)
        .skip(skip)
        .limit(parsedLimit);
    }

    const favoriteIdSet = await getUserFavoriteIdSet(req.user?._id);
    const hydratedRecipes = recipes.map((recipe) => {
      const recipeObj = typeof recipe.toObject === 'function' ? recipe.toObject() : recipe;
      return attachUserRecipeFlags(recipeObj, req.user, favoriteIdSet);
    });

    res.status(200).json({
      success: true,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit),
      recipes: hydratedRecipes,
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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid recipe ID' });
    }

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
    const favoriteIdSet = await getUserFavoriteIdSet(req.user?._id);

    // If logged in, evaluate recipe against user's active pantry batches
    if (req.user) {
      const pantryItems = await Pantry.find({
        user: req.user._id,
        isDepleted: { $ne: true },
        quantity: { $gt: 0 },
      });
      evaluatedRecipe = evaluateRecipeAgainstPantry(recipe, pantryItems);
    }

    evaluatedRecipe = attachUserRecipeFlags(evaluatedRecipe, req.user, favoriteIdSet);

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

    // 1. Fetch user's active pantry batches
    const pantryItems = await Pantry.find({
      user: req.user._id,
      isDepleted: { $ne: true },
      quantity: { $gt: 0 },
    });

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
    const favoriteIdSet = await getUserFavoriteIdSet(req.user?._id);

    // 3. Evaluate each recipe against pantry items
    let matchedRecipes = allRecipes.map((recipe) => {
      const evaluated = evaluateRecipeAgainstPantry(recipe, pantryItems);
      return attachUserRecipeFlags(evaluated, req.user, favoriteIdSet);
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

    const favoriteIdSet = await getUserFavoriteIdSet(req.user?._id);
    const hydratedRecipes = recipes.map((recipe) =>
      attachUserRecipeFlags(recipe.toObject(), req.user, favoriteIdSet)
    );

    res.status(200).json({
      success: true,
      count: hydratedRecipes.length,
      recipes: hydratedRecipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's private favourite recipes
// @route   GET /api/recipes/favorites
// @access  Private
const getFavoriteRecipes = async (req, res, next) => {
  try {
    const userDoc = await User.findById(req.user._id).select('favorites');
    const rawFavIds = (userDoc?.favorites || []).map((favId) => favId.toString());

    if (rawFavIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        recipes: [],
      });
    }

    const accessibleRecipes = await Recipe.find({
      _id: { $in: rawFavIds },
      $or: [{ status: 'public' }, { user: req.user._id }],
    }).populate('user', 'name email');

    const byId = new Map(accessibleRecipes.map((r) => [r._id.toString(), r]));
    // Preserve most recently favourited first
    const orderedRecipes = [...rawFavIds]
      .reverse()
      .map((favId) => byId.get(favId))
      .filter(Boolean);

    const favoriteIdSet = new Set(rawFavIds);
    const hydratedRecipes = orderedRecipes.map((recipe) =>
      attachUserRecipeFlags(recipe.toObject(), req.user, favoriteIdSet)
    );

    res.status(200).json({
      success: true,
      count: hydratedRecipes.length,
      recipes: hydratedRecipes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a recipe to the current user's private favourites
// @route   POST /api/recipes/:id/favorite
// @access  Private
const addFavoriteRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid recipe ID' });
    }

    const recipe = await Recipe.findById(id);
    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    if (
      recipe.status === 'private' &&
      recipe.user.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to favourite this private recipe',
      });
    }

    await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { favorites: recipe._id } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      isFavorited: true,
      message: 'Recipe added to your favourites!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a recipe from the current user's private favourites
// @route   DELETE /api/recipes/:id/favorite
// @access  Private
const removeFavoriteRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid recipe ID' });
    }

    await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { favorites: new mongoose.Types.ObjectId(id) } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      isFavorited: false,
      message: 'Recipe removed from favourites.',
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

    if (!isValidRecipeImageValue(image)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid http(s) image URL or upload an image file.',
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
      image: normalizeRecipeImage(image),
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

    if (image !== undefined && !isValidRecipeImageValue(image)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid http(s) image URL or upload an image file.',
      });
    }

    const previousImage = recipe.image;

    if (title) recipe.title = title.trim();
    if (description) recipe.description = description.trim();
    if (category) recipe.category = category;
    if (cookingTime) recipe.cookingTime = Number(cookingTime);
    if (servings) recipe.servings = Number(servings);
    if (image !== undefined) recipe.image = normalizeRecipeImage(image);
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
    if (previousImage && previousImage !== updated.image) {
      await deleteLocalRecipeImage(previousImage);
    }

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

    const oldImage = recipe.image;
    await recipe.deleteOne();
    await User.updateMany({ favorites: recipe._id }, { $pull: { favorites: recipe._id } });
    await deleteLocalRecipeImage(oldImage);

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
  getFavoriteRecipes,
  addFavoriteRecipe,
  removeFavoriteRecipe,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  likeRecipe,
  unlikeRecipe,
  uploadRecipeImageHandler,
  getRecipeUploadSignature,
};
