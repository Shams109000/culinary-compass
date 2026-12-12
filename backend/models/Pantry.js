const mongoose = require('mongoose');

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
    category: {
      type: String,
      enum: [
        'Produce',
        'Dairy & Eggs',
        'Meat & Seafood',
        'Pantry & Grains',
        'Spices & Seasonings',
        'Bakery',
        'Beverages',
        'Other',
      ],
      default: 'Produce',
    },
    expiryDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to help fast lookup of a user's ingredient
pantrySchema.index({ user: 1, ingredient: 1 });
pantrySchema.index({ user: 1, expiryDate: 1 });

const Pantry = mongoose.model('Pantry', pantrySchema);

module.exports = Pantry;
