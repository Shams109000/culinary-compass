const mongoose = require('mongoose');
const { PANTRY_CATEGORIES, LEGACY_CATEGORIES } = require('../config/expiryConfig');

const ALL_CATEGORIES = Array.from(new Set([...PANTRY_CATEGORIES, ...LEGACY_CATEGORIES]));

const pantrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ingredient: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
    },
    normalizedIngredient: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      default: 1,
      min: [0, 'Quantity cannot be negative'],
    },
    unit: {
      type: String,
      default: 'pieces',
      trim: true,
    },
    unitNormalized: {
      type: String,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: ALL_CATEGORIES,
      default: 'Other',
    },
    storageType: {
      type: String,
      enum: ['refrigerated', 'frozen', 'room_temp'],
      default: 'refrigerated',
    },
    isOpened: {
      type: Boolean,
      default: false,
    },
    // Local calendar date string ('YYYY-MM-DD') for consistent same-day batch grouping
    addedDate: {
      type: String,
      trim: true,
      index: true,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    // Local calendar expiry string ('YYYY-MM-DD' or null) for exact batch matching
    expiryDateKey: {
      type: String,
      trim: true,
      default: null,
    },
    isDepleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Query indexes for pantry lookup and FIFO consumption
pantrySchema.index({ user: 1, normalizedIngredient: 1, isDepleted: 1 });
pantrySchema.index({ user: 1, expiryDate: 1, createdAt: 1 });

// Partial unique index guaranteeing atomic same-day + same-expiry + same-unit batch uniqueness
// while safely preserving legacy records without addedDate.
pantrySchema.index(
  {
    user: 1,
    normalizedIngredient: 1,
    addedDate: 1,
    expiryDateKey: 1,
    unitNormalized: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      isDepleted: false,
      addedDate: { $type: 'string' },
    },
  }
);

const Pantry = mongoose.model('Pantry', pantrySchema);

module.exports = Pantry;
