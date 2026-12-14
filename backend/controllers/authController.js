const bcrypt = require('bcryptjs');
const User = require('../models/User');
const OtpVerification = require('../models/OtpVerification');
const generateToken = require('../utils/generateToken');
const {
  OTP_EXPIRY_MS,
  RESEND_COOLDOWN_MS,
  RESET_TOKEN_EXPIRY_MS,
  RECORD_TTL_MS,
  MAX_OTP_ATTEMPTS,
  normalizeEmail,
  isValidEmail,
  isValidOtpFormat,
  generateSixDigitOtp,
  generateResetToken,
  hashOtp,
  hashResetToken,
  safeCompareHex,
} = require('../utils/otpHelpers');
const {
  sendSignupOtpEmail,
  sendForgotPasswordOtpEmail,
} = require('../services/emailService');

const GENERIC_FORGOT_PASSWORD_MSG =
  'If an account exists with this email, a verification code has been sent.';
const GENERIC_RESEND_FORGOT_MSG =
  'If an account exists with this email, a new verification code has been sent.';

const serializeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isEmailVerified: user.isEmailVerified !== false,
  createdAt: user.createdAt,
});

const getCooldownRemainingSeconds = (resendAvailableAt, now = new Date()) => {
  if (!resendAvailableAt) return 0;
  const diffMs = new Date(resendAvailableAt).getTime() - now.getTime();
  return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
};

/**
 * Restore or remove the OTP verification document if email dispatch fails,
 * so a transient SMTP failure does not trap the user in a cooldown lock.
 */
const rollbackOtpRecord = async (previousRecord, email, purpose) => {
  try {
    if (!previousRecord) {
      await OtpVerification.deleteOne({ email, purpose });
    } else {
      await OtpVerification.updateOne(
        { _id: previousRecord._id },
        {
          $set: {
            otpHash: previousRecord.otpHash,
            otpExpiresAt: previousRecord.otpExpiresAt,
            attempts: previousRecord.attempts,
            resendAvailableAt: previousRecord.resendAvailableAt,
            pendingUser: previousRecord.pendingUser,
            resetTokenHash: previousRecord.resetTokenHash,
            resetTokenExpiresAt: previousRecord.resetTokenExpiresAt,
            expiresAt: previousRecord.expiresAt,
          },
        }
      );
    }
  } catch (rollbackErr) {
    console.error('OTP rollback warning:', rollbackErr.message);
  }
};

/**
 * Shared atomic OTP verification for both 'signup' and 'forgot-password'.
 * Prevents concurrent brute-force attempts and duplicate OTP reuse.
 */
const verifyAndConsumeOtpRecord = async ({ email, purpose, rawOtp }) => {
  const cleanOtp = String(rawOtp || '').trim();
  const genericExpiredMsg =
    purpose === 'signup'
      ? 'Verification code has expired or is invalid. Please request a new code.'
      : 'Invalid or expired verification code.';

  if (!isValidOtpFormat(cleanOtp)) {
    return { ok: false, status: 400, message: 'Please enter a valid 6-digit verification code.' };
  }

  const now = new Date();
  const record = await OtpVerification.findOne({ email, purpose });

  if (!record || !record.otpHash || record.otpExpiresAt <= now) {
    return { ok: false, status: 400, message: genericExpiredMsg };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      message: 'Too many incorrect verification attempts. Please request a new code.',
      attemptsRemaining: 0,
    };
  }

  const candidateHash = hashOtp(purpose, email, cleanOtp);
  const matches = safeCompareHex(candidateHash, record.otpHash);

  if (!matches) {
    const incremented = await OtpVerification.findOneAndUpdate(
      { _id: record._id, otpHash: record.otpHash, attempts: { $lt: MAX_OTP_ATTEMPTS } },
      { $inc: { attempts: 1 } },
      { new: true }
    );

    if (!incremented || incremented.attempts >= MAX_OTP_ATTEMPTS) {
      await OtpVerification.updateOne(
        { _id: record._id },
        { $set: { otpHash: null } }
      );
      return {
        ok: false,
        status: 429,
        message: 'Too many incorrect verification attempts. Please request a new code.',
        attemptsRemaining: 0,
      };
    }

    const attemptsRemaining = Math.max(0, MAX_OTP_ATTEMPTS - incremented.attempts);
    return {
      ok: false,
      status: 400,
      message: `Invalid verification code. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining.`,
      attemptsRemaining,
    };
  }

  if (purpose === 'signup') {
    const claimed = await OtpVerification.findOneAndDelete({
      _id: record._id,
      otpHash: record.otpHash,
      otpExpiresAt: { $gt: now },
      attempts: { $lt: MAX_OTP_ATTEMPTS },
    });

    if (!claimed) {
      return { ok: false, status: 400, message: genericExpiredMsg };
    }

    return { ok: true, claimed };
  }

  // Purpose: 'forgot-password' -> generate short-lived single-use reset authorization
  const resetToken = generateResetToken();
  const resetTokenHash = hashResetToken('forgot-password', email, resetToken);
  const resetTokenExpiresAt = new Date(now.getTime() + RESET_TOKEN_EXPIRY_MS);

  const updated = await OtpVerification.findOneAndUpdate(
    {
      _id: record._id,
      otpHash: record.otpHash,
      otpExpiresAt: { $gt: now },
      attempts: { $lt: MAX_OTP_ATTEMPTS },
    },
    {
      $set: {
        otpHash: null,
        attempts: 0,
        resetTokenHash,
        resetTokenExpiresAt,
        expiresAt: new Date(now.getTime() + RECORD_TTL_MS),
      },
    },
    { new: true }
  );

  if (!updated) {
    return { ok: false, status: 400, message: genericExpiredMsg };
  }

  return { ok: true, resetToken };
};

// @desc    Step 1 of signup: validate details, store hashed OTP & send verification email
// @route   POST /api/auth/signup (alias: POST /api/auth/register)
// @access  Public
const signupWithOtp = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    const trimmedName = String(name || '').trim();
    const normalizedEmail = normalizeEmail(email);

    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields.',
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.isEmailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const now = new Date();
    const existingOtp = await OtpVerification.findOne({
      email: normalizedEmail,
      purpose: 'signup',
    }).lean();

    if (existingOtp && existingOtp.resendAvailableAt > now) {
      const retryAfterSeconds = getCooldownRemainingSeconds(existingOtp.resendAvailableAt, now);
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryAfterSeconds} seconds before requesting another verification code.`,
        retryAfterSeconds,
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const otp = generateSixDigitOtp();
    const otpHash = hashOtp('signup', normalizedEmail, otp);
    const otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
    const resendAvailableAt = new Date(now.getTime() + RESEND_COOLDOWN_MS);
    const expiresAt = new Date(now.getTime() + RECORD_TTL_MS);

    const payload = {
      email: normalizedEmail,
      purpose: 'signup',
      otpHash,
      otpExpiresAt,
      attempts: 0,
      resendAvailableAt,
      pendingUser: {
        name: trimmedName,
        passwordHash,
      },
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      expiresAt,
    };

    if (existingOtp) {
      const updated = await OtpVerification.findOneAndUpdate(
        {
          _id: existingOtp._id,
          resendAvailableAt: { $lte: now },
        },
        { $set: payload },
        { new: true }
      );
      if (!updated) {
        return res.status(429).json({
          success: false,
          message: 'A verification code was just sent. Please wait before trying again.',
          retryAfterSeconds: 60,
        });
      }
    } else {
      try {
        await OtpVerification.create(payload);
      } catch (createErr) {
        if (createErr.code === 11000) {
          return res.status(429).json({
            success: false,
            message: 'A verification code was just sent. Please wait before trying again.',
            retryAfterSeconds: 60,
          });
        }
        throw createErr;
      }
    }

    try {
      await sendSignupOtpEmail({
        to: normalizedEmail,
        name: trimmedName,
        otp,
        expiresMinutes: 5,
      });
    } catch (emailErr) {
      console.error('Signup OTP email dispatch failed:', emailErr.message);
      await rollbackOtpRecord(existingOtp, normalizedEmail, 'signup');
      return res.status(emailErr.statusCode || 503).json({
        success: false,
        message: 'Unable to send verification email right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      success: true,
      requiresOtpVerification: true,
      message: 'Verification code sent to your email address.',
      email: normalizedEmail,
      expiresInSeconds: 300,
      cooldownSeconds: 60,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 2 of signup: verify 6-digit OTP, activate account & issue JWT
// @route   POST /api/auth/verify-signup-otp
// @access  Public
const verifySignupOtp = async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    const { otp } = req.body;

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const existingVerified = await User.findOne({ email: normalizedEmail });
    if (existingVerified && existingVerified.isEmailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email is already verified. Please sign in.',
      });
    }

    const verification = await verifyAndConsumeOtpRecord({
      email: normalizedEmail,
      purpose: 'signup',
      rawOtp: otp,
    });

    if (!verification.ok) {
      return res.status(verification.status).json({
        success: false,
        message: verification.message,
        ...(verification.attemptsRemaining !== undefined
          ? { attemptsRemaining: verification.attemptsRemaining }
          : {}),
      });
    }

    const pending = verification.claimed.pendingUser;
    if (!pending?.name || !pending?.passwordHash) {
      return res.status(400).json({
        success: false,
        message: 'Pending registration details expired. Please sign up again.',
      });
    }

    let user = existingVerified;
    if (user) {
      user.name = pending.name;
      user.password = pending.passwordHash;
      user.isEmailVerified = true;
      user.$locals.skipPasswordHash = true;
      await user.save();
    } else {
      user = new User({
        name: pending.name,
        email: normalizedEmail,
        password: pending.passwordHash,
        role: 'user',
        isEmailVerified: true,
      });
      user.$locals.skipPasswordHash = true;
      await user.save();
    }

    const token = generateToken(user._id, user.role, user.tokenVersion ?? 0);

    return res.status(201).json({
      success: true,
      message: 'Account created and email verified successfully!',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    next(error);
  }
};

// @desc    Resend signup verification OTP (60s cooldown, invalidates previous OTP)
// @route   POST /api/auth/resend-signup-otp
// @access  Public
const resendSignupOtp = async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const existingVerified = await User.findOne({ email: normalizedEmail });
    if (existingVerified && existingVerified.isEmailVerified !== false) {
      return res.status(409).json({
        success: false,
        message: 'This account is already verified. Please sign in.',
      });
    }

    const now = new Date();
    const existingOtp = await OtpVerification.findOne({
      email: normalizedEmail,
      purpose: 'signup',
    }).lean();

    if (!existingOtp || !existingOtp.pendingUser?.passwordHash) {
      return res.status(400).json({
        success: false,
        message: 'No pending registration found for this email. Please sign up again.',
      });
    }

    if (existingOtp.resendAvailableAt > now) {
      const retryAfterSeconds = getCooldownRemainingSeconds(existingOtp.resendAvailableAt, now);
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryAfterSeconds} seconds before resending the verification code.`,
        retryAfterSeconds,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp('signup', normalizedEmail, otp);
    const updated = await OtpVerification.findOneAndUpdate(
      { _id: existingOtp._id, resendAvailableAt: { $lte: now } },
      {
        $set: {
          otpHash,
          otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
          attempts: 0,
          resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS),
          expiresAt: new Date(now.getTime() + RECORD_TTL_MS),
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(429).json({
        success: false,
        message: 'Please wait before requesting another verification code.',
        retryAfterSeconds: 60,
      });
    }

    try {
      await sendSignupOtpEmail({
        to: normalizedEmail,
        name: existingOtp.pendingUser.name,
        otp,
        expiresMinutes: 5,
      });
    } catch (emailErr) {
      console.error('Resend signup OTP email failed:', emailErr.message);
      await rollbackOtpRecord(existingOtp, normalizedEmail, 'signup');
      return res.status(emailErr.statusCode || 503).json({
        success: false,
        message: 'Unable to resend verification email right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'A new verification code has been sent to your email.',
      expiresInSeconds: 300,
      cooldownSeconds: 60,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token (blocks unverified accounts safely)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (user) {
      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
      }

      if (user.isEmailVerified === false) {
        return res.status(403).json({
          success: false,
          requiresVerification: true,
          message: 'Please verify your email address before logging in.',
        });
      }

      const token = generateToken(user._id, user.role, user.tokenVersion ?? 0);

      return res.status(200).json({
        success: true,
        message: 'Welcome back! Login successful.',
        token,
        user: serializeUser(user),
      });
    }

    // Check if an unverified pending signup exists with matching credentials
    const pendingSignup = await OtpVerification.findOne({
      email: normalizedEmail,
      purpose: 'signup',
    }).select('pendingUser');

    if (pendingSignup?.pendingUser?.passwordHash) {
      const matchesPending = await bcrypt.compare(
        password,
        pendingSignup.pendingUser.passwordHash
      );
      if (matchesPending) {
        return res.status(403).json({
          success: false,
          requiresVerification: true,
          message: 'Please verify your email address before logging in.',
        });
      }
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 1 of forgot-password: request OTP without revealing whether email exists
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your email address.',
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.isEmailVerified === false) {
      // Do not reveal account existence or verification status
      return res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_PASSWORD_MSG,
        expiresInSeconds: 300,
        cooldownSeconds: 60,
      });
    }

    const now = new Date();
    const existingOtp = await OtpVerification.findOne({
      email: normalizedEmail,
      purpose: 'forgot-password',
    }).lean();

    if (existingOtp && existingOtp.resendAvailableAt > now) {
      const retryAfterSeconds = getCooldownRemainingSeconds(existingOtp.resendAvailableAt, now);
      return res.status(200).json({
        success: true,
        message: GENERIC_FORGOT_PASSWORD_MSG,
        expiresInSeconds: 300,
        cooldownSeconds: retryAfterSeconds,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp('forgot-password', normalizedEmail, otp);
    const payload = {
      email: normalizedEmail,
      purpose: 'forgot-password',
      otpHash,
      otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      attempts: 0,
      resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      expiresAt: new Date(now.getTime() + RECORD_TTL_MS),
    };

    if (existingOtp) {
      const updated = await OtpVerification.findOneAndUpdate(
        { _id: existingOtp._id, resendAvailableAt: { $lte: now } },
        { $set: payload },
        { new: true }
      );
      if (!updated) {
        return res.status(200).json({
          success: true,
          message: GENERIC_FORGOT_PASSWORD_MSG,
          expiresInSeconds: 300,
          cooldownSeconds: 60,
        });
      }
    } else {
      try {
        await OtpVerification.create(payload);
      } catch (createErr) {
        if (createErr.code === 11000) {
          return res.status(200).json({
            success: true,
            message: GENERIC_FORGOT_PASSWORD_MSG,
            expiresInSeconds: 300,
            cooldownSeconds: 60,
          });
        }
        throw createErr;
      }
    }

    try {
      await sendForgotPasswordOtpEmail({
        to: normalizedEmail,
        name: user.name,
        otp,
        expiresMinutes: 5,
      });
    } catch (emailErr) {
      console.error('Forgot-password OTP email failed:', emailErr.message);
      await rollbackOtpRecord(existingOtp, normalizedEmail, 'forgot-password');
      return res.status(emailErr.statusCode || 503).json({
        success: false,
        message: 'Unable to send verification email right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      success: true,
      message: GENERIC_FORGOT_PASSWORD_MSG,
      expiresInSeconds: 300,
      cooldownSeconds: 60,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resend forgot-password verification OTP with 60s cooldown
// @route   POST /api/auth/resend-forgot-password-otp
// @access  Public
const resendForgotPasswordOtp = async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.isEmailVerified === false) {
      return res.status(200).json({
        success: true,
        message: GENERIC_RESEND_FORGOT_MSG,
        expiresInSeconds: 300,
        cooldownSeconds: 60,
      });
    }

    const now = new Date();
    const existingOtp = await OtpVerification.findOne({
      email: normalizedEmail,
      purpose: 'forgot-password',
    }).lean();

    if (existingOtp && existingOtp.resendAvailableAt > now) {
      const retryAfterSeconds = getCooldownRemainingSeconds(existingOtp.resendAvailableAt, now);
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryAfterSeconds} seconds before requesting another verification code.`,
        retryAfterSeconds,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp('forgot-password', normalizedEmail, otp);
    const payload = {
      email: normalizedEmail,
      purpose: 'forgot-password',
      otpHash,
      otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      attempts: 0,
      resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      expiresAt: new Date(now.getTime() + RECORD_TTL_MS),
    };

    if (existingOtp) {
      const updated = await OtpVerification.findOneAndUpdate(
        { _id: existingOtp._id, resendAvailableAt: { $lte: now } },
        { $set: payload },
        { new: true }
      );
      if (!updated) {
        return res.status(429).json({
          success: false,
          message: 'Please wait before requesting another verification code.',
          retryAfterSeconds: 60,
        });
      }
    } else {
      try {
        await OtpVerification.create(payload);
      } catch (createErr) {
        if (createErr.code === 11000) {
          return res.status(429).json({
            success: false,
            message: 'Please wait before requesting another verification code.',
            retryAfterSeconds: 60,
          });
        }
        throw createErr;
      }
    }

    try {
      await sendForgotPasswordOtpEmail({
        to: normalizedEmail,
        name: user.name,
        otp,
        expiresMinutes: 5,
      });
    } catch (emailErr) {
      console.error('Resend forgot-password OTP failed:', emailErr.message);
      await rollbackOtpRecord(existingOtp, normalizedEmail, 'forgot-password');
      return res.status(emailErr.statusCode || 503).json({
        success: false,
        message: 'Unable to send verification email right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      success: true,
      message: GENERIC_RESEND_FORGOT_MSG,
      expiresInSeconds: 300,
      cooldownSeconds: 60,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 2 of forgot-password: verify OTP and issue single-use reset token
// @route   POST /api/auth/verify-forgot-password-otp
// @access  Public
const verifyForgotPasswordOtp = async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    const { otp } = req.body;

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const verification = await verifyAndConsumeOtpRecord({
      email: normalizedEmail,
      purpose: 'forgot-password',
      rawOtp: otp,
    });

    if (!verification.ok) {
      return res.status(verification.status).json({
        success: false,
        message: verification.message,
        ...(verification.attemptsRemaining !== undefined
          ? { attemptsRemaining: verification.attemptsRemaining }
          : {}),
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Email verified. Please enter your new password.',
      resetToken: verification.resetToken,
      expiresInSeconds: 600,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 3 of forgot-password: reset password with single-use token & invalidate existing sessions
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, newPassword, confirmPassword } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail) || !resetToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required password reset fields.',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const expectedTokenHash = hashResetToken('forgot-password', normalizedEmail, resetToken);
    const now = new Date();

    // Atomically consume the reset authorization so it cannot be reused
    const consumed = await OtpVerification.findOneAndDelete({
      email: normalizedEmail,
      purpose: 'forgot-password',
      resetTokenHash: expectedTokenHash,
      resetTokenExpiresAt: { $gt: now },
    });

    if (!consumed) {
      return res.status(400).json({
        success: false,
        message: 'Password reset authorization is invalid or has expired. Please restart the reset process.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.isEmailVerified === false) {
      return res.status(400).json({
        success: false,
        message: 'Unable to reset password for this account.',
      });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Defensive cleanup of any stale reset records for this email
    await OtpVerification.deleteMany({ email: normalizedEmail, purpose: 'forgot-password' });

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully! Please sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.name) user.name = req.body.name;
    if (req.body.password) {
      if (req.body.password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters long',
        });
      }
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.status(200).json({
      success: true,
      user: serializeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser: signupWithOtp,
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
};
