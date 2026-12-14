const crypto = require('crypto');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RECORD_TTL_MS = 30 * 60 * 1000; // 30 minutes for MongoDB TTL cleanup
const MAX_OTP_ATTEMPTS = 5;

const getHmacKey = () =>
  process.env.OTP_SECRET ||
  process.env.JWT_SECRET ||
  'culinary_compass_default_secret_key_2026';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));

const isValidOtpFormat = (otp) => /^\d{6}$/.test(String(otp || '').trim());

const generateSixDigitOtp = () => crypto.randomInt(100000, 1000000).toString();

const generateResetToken = () => crypto.randomBytes(32).toString('hex');

const hashScopedSecret = (kind, purpose, email, rawSecret) => {
  return crypto
    .createHmac('sha256', getHmacKey())
    .update(`${kind}:${purpose}:${normalizeEmail(email)}:${String(rawSecret || '').trim()}`)
    .digest('hex');
};

const hashOtp = (purpose, email, otp) => hashScopedSecret('otp', purpose, email, otp);

const hashResetToken = (purpose, email, token) => hashScopedSecret('reset', purpose, email, token);

const safeCompareHex = (a, b) => {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

module.exports = {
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
};
