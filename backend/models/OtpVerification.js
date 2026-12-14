const mongoose = require('mongoose');

const otpVerificationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    purpose: {
      type: String,
      enum: ['signup', 'forgot-password'],
      required: true,
    },
    otpHash: {
      type: String,
      default: null,
    },
    otpExpiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    resendAvailableAt: {
      type: Date,
      required: true,
    },
    // Stores pending verified-pending registration details (password is already bcrypt-hashed)
    pendingUser: {
      name: { type: String, trim: true },
      passwordHash: { type: String },
    },
    // Short-lived single-use reset authorization hash after forgot-password OTP succeeds
    resetTokenHash: {
      type: String,
      default: null,
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
    },
    // MongoDB TTL cleanup field; code also always validates explicit expiry timestamps
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Strictly one active record per normalized email and purpose
otpVerificationSchema.index({ email: 1, purpose: 1 }, { unique: true });

// Automatically remove expired OTP records in the background
otpVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OtpVerification = mongoose.model('OtpVerification', otpVerificationSchema);

module.exports = OtpVerification;
