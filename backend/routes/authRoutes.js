const express = require('express');
const router = express.Router();
const {
  signupWithOtp,
  verifySignupOtp,
  resendSignupOtp,
  loginUser,
  forgotPassword,
  resendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPassword,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');
const { normalizeEmail } = require('../utils/otpHelpers');

const otpSendLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: 'Too many verification code requests. Please try again later.',
  keyGenerator: (req, ip) => `otp-send:${ip}:${normalizeEmail(req.body?.email) || 'anon'}`,
});

const otpVerifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many verification attempts. Please wait a few minutes and try again.',
  keyGenerator: (req, ip) => `otp-verify:${ip}:${normalizeEmail(req.body?.email) || 'anon'}`,
});

const resetPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset attempts. Please try again later.',
  keyGenerator: (req, ip) => `pw-reset:${ip}:${normalizeEmail(req.body?.email) || 'anon'}`,
});

// Signup with Email OTP verification (preserve /register alias safely)
router.post('/signup', otpSendLimiter, signupWithOtp);
router.post('/register', otpSendLimiter, signupWithOtp);
router.post('/verify-signup-otp', otpVerifyLimiter, verifySignupOtp);
router.post('/resend-signup-otp', otpSendLimiter, resendSignupOtp);

// Standard login & session
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

// Forgot-password with Email OTP verification
router.post('/forgot-password', otpSendLimiter, forgotPassword);
router.post('/resend-forgot-password-otp', otpSendLimiter, resendForgotPasswordOtp);
router.post('/verify-forgot-password-otp', otpVerifyLimiter, verifyForgotPasswordOtp);
router.post('/reset-password', resetPasswordLimiter, resetPassword);

module.exports = router;
