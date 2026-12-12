const mongoose = require('mongoose');

const ingredientItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: [0, 'Quantity cannot be negative'],
    },
    unit: {
      type: String,
      default: 'pieces',
      trim: true,
    },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide a recipe title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide a description'],
      trim: true,
    },
    ingredients: {
      type: [ingredientItemSchema],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'A recipe must have at least one ingredient',
      },
    },
    instructions: {
      type: [String],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'A recipe must have at least one instruction step',
      },
    },
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=800&q=80',
    },
    category: {
      type: String,
      required: [true, 'Please specify a category'],
      enum: [
        'Breakfast',
        'Lunch',
        'Dinner',
        'Snacks',
        'Desserts',
        'Vegetarian',
        'Non-Vegetarian',
        'Healthy',
        'Quick Meals',
      ],
      index: true,
    },
    cookingTime: {
      type: Number,
      required: [true, 'Cooking time (in minutes) is required'],
      min: [1, 'Cooking time must be at least 1 minute'],
    },
    servings: {
      type: Number,
      default: 2,
      min: [1, 'Servings must be at least 1'],
    },
    isGlobal: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes for searching and discovery
recipeSchema.index({ title: 'text', description: 'text', 'ingredients.name': 'text' });
recipeSchema.index({ createdAt: -1 });

const Recipe = mongoose.model('Recipe', recipeSchema);

module.exports = Recipe;
